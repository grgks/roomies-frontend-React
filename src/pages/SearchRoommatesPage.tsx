import {useState, useEffect, useCallback, useRef} from 'react';
import Layout from '@/components/Layout';
import PageTable from '@/components/PageTable';
import {Button} from '@/components/ui/button';
import useAuth from '@/hooks/useAuth';
import {useNavigate} from 'react-router-dom';
import {searchRoommatesWithScores} from '@/services/roommateService';
import {getMyRoommatePreferences, getRoommateProfile} from '@/api/searchApi';
import {getMyHouse} from '@/api/houseApi';
import {getMyInquiries} from '@/api/inquiryApi';
import RoommateFilterPanel, {type RoommateFilterValues} from '@/components/RoommateFilterPanel';
import RoommateCharacteristics from '@/components/RoommateCharacteristics';
import InquiryModal from '@/components/InquiryModal';
import usePageTitle from '@/hooks/usePageTitle';
import {useTranslation} from 'react-i18next';
import {AVATARS} from '@/utils/constants';
import type {RoommateSearch, RoommateFilters, Inquiry} from '@/types';
import type {RoommateProfile} from '@/types/searchSchemas';
import {InquiryStatus} from '@/types/enums';
import InlineError from '@/components/InlineError';

const EMPTY_FILTERS: RoommateFilterValues = {
    firstname: '', lastname: '',
    smoking: '', hasPets: '', noiseLevel: '', visitors: '',
    lgbtqFriendly: false, minAge: '', maxAge: '',
};

const SearchRoommatesPage = () => {
    const {houseId, roommateId} = useAuth();
    const navigate = useNavigate();
    const {t} = useTranslation();

    // Data state
    const [roommates, setRoommates] = useState<RoommateSearch[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null); // i18n key: the search itself failed
    const [scores, setScores] = useState<Record<number, number>>({});
    const [sortByRating, setSortByRating] = useState(false);

    // only the owner approaches roommates. a plain member would get 403 from the backend
    const [isOwner, setIsOwner] = useState(false);

    // my inquiries for my house, keyed by the other participant
    const [inquiryByRoommate, setInquiryByRoommate] = useState<Map<number, Inquiry>>(new Map());

    // Pagination state
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [loadMoreError, setLoadMoreError] = useState(false); // next page failed: shows "Try again" below the table

    // Keep current filters in a ref so loadMore always sees the latest
    const activeFiltersRef = useRef<RoommateFilters>({});

    // Profile data for characteristic icons
    const [profiles, setProfiles] = useState<Record<number, RoommateProfile>>({});

    // Filter state. lifted so the page can build the API query
    const [filterValues, setFilterValues] = useState<RoommateFilterValues>(EMPTY_FILTERS);
    const [filtersApplied, setFiltersApplied] = useState(false);

    usePageTitle(t('searchRoommate'));

    //helpers

    const buildFilters = (v: RoommateFilterValues): RoommateFilters => {
        const f: RoommateFilters = {};
        if (v.firstname) f.firstname = v.firstname;
        if (v.lastname) f.lastname = v.lastname;
        if (v.smoking) f.smoking = v.smoking;
        if (v.hasPets === 'true') f.hasPets = true;
        if (v.hasPets === 'false') f.hasPets = false;
        if (v.noiseLevel) f.noiseLevel = v.noiseLevel;
        if (v.visitors) f.visitors = v.visitors;
        if (v.lgbtqFriendly) f.lgbtqFriendly = true;
        if (v.minAge) f.minAge = Number(v.minAge);
        if (v.maxAge) f.maxAge = Number(v.maxAge);
        return f;
    };

    const hasActiveFilters = (v: RoommateFilterValues) =>
        !!(v.firstname || v.lastname || v.smoking || v.hasPets ||
            v.noiseLevel || v.visitors || v.lgbtqFriendly || v.minAge || v.maxAge);

    // allSettled: one missing profile only hides that row's icons, not the whole search (same as SearchHousesPage)
    const fetchProfiles = useCallback(async (list: RoommateSearch[]) => {
        if (list.length === 0) return;
        const results = await Promise.allSettled(
            list.map(r => getRoommateProfile(r.id))
        );
        const map: Record<number, RoommateProfile> = {};
        results.forEach((r, i) => {
            if (r.status === 'fulfilled' && r.value) map[list[i].id] = r.value;
        });
        setProfiles(prev => ({ ...prev, ...map }));
    }, []);

    // never rejects: on failure isOwner stays false, so the results show without inquiry actions
    // (the safe default: a plain member would get 403 anyway)
    const loadOwnerContext = useCallback(async () => {
        if (!houseId) return;
        try {
            const [myHouse, inquiries] = await Promise.all([getMyHouse(), getMyInquiries()]);
            // null = stale houseId: not an owner, so no inquiry actions
            setIsOwner(myHouse !== null && myHouse.ownerId === roommateId);
            setInquiryByRoommate(new Map(
                inquiries
                    .filter(inq => inq.houseId === houseId)
                    .map(inq => [inq.initiatorId === roommateId ? inq.recipientId : inq.initiatorId, inq])
            ));
        } catch (err) {
            console.error('Could not load owner context', err);
        }
    }, [houseId, roommateId]);

    // Fresh search (page 0). replaces results
    const doSearch = useCallback(async (filters: RoommateFilters) => {
        activeFiltersRef.current = filters;
        const result = await searchRoommatesWithScores(filters, 0);
        setRoommates(result.roommates);
        setScores(result.scores);
        setPage(0);
        setHasMore(result.currentPage + 1 < result.totalPages);
        setProfiles({});
        await fetchProfiles(result.roommates);
    }, [fetchProfiles]);

    // Load next page.  appends results
    const loadMore = useCallback(async () => {
        if (loadingMore || !hasMore) return;
        setLoadingMore(true);
        try {
            const nextPage = page + 1;
            const result = await searchRoommatesWithScores(activeFiltersRef.current, nextPage);
            setRoommates(prev => [...prev, ...result.roommates]);
            setScores(prev => ({...prev, ...result.scores}));
            setPage(nextPage);
            setHasMore(nextPage + 1 < result.totalPages);
            await fetchProfiles(result.roommates);
        } catch (err) {
            console.error('Could not load more roommates', err);
            // stop infinite scroll, otherwise the visible sentinel would retry in a loop;
            // the InlineError below the table offers "Try again"
            setHasMore(false);
            setLoadMoreError(true);
        } finally {
            setLoadingMore(false);
        }
    }, [page, hasMore, loadingMore, fetchProfiles]);

    //Initial load
    useEffect(() => {
        const init = async () => {
            setLoading(true);
            try {
                // preferences are only filter defaults: a failure must not block the search (same as SearchHousesPage)
                try {
                    const prefs = await getMyRoommatePreferences();
                    if (prefs) {
                        const initial: RoommateFilterValues = {...EMPTY_FILTERS};
                        if (prefs.smoking) initial.smoking = prefs.smoking;
                        if (prefs.noiseLevel) initial.noiseLevel = prefs.noiseLevel;
                        if (prefs.visitors) initial.visitors = prefs.visitors;
                        if (prefs.lgbtqFriendly) initial.lgbtqFriendly = true;
                        if (prefs.minAge != null) initial.minAge = String(prefs.minAge);
                        if (prefs.maxAge != null) initial.maxAge = String(prefs.maxAge);
                        if (prefs.pets === 'NO') initial.hasPets = 'false';
                        else if (prefs.pets === 'YES') initial.hasPets = 'true';
                        setFilterValues(initial);
                    }
                } catch {
                    // no preferences saved: that's fine
                }

                await doSearch({});
            } catch {
                setError('couldNotLoadRoommates'); // i18n key, translated at render
            } finally {
                setLoading(false);
            }
        };
        void init(); // errors handled above
    }, [doSearch]);

    // separate effect: a change of houseId reloads only the owner actions, not the search or the filters
    useEffect(() => {
        void loadOwnerContext(); // catches its own errors
    }, [loadOwnerContext]);

    //handlers

    const handleSearch = async () => {
        setLoading(true);
        setError(null);          // clear a previous failure
        setLoadMoreError(false); // a fresh search starts from page 0
        try {
            await doSearch(buildFilters(filterValues));
            setFiltersApplied(hasActiveFilters(filterValues));
        } catch {
            setError('couldNotLoadRoommates'); // i18n key, translated at render
        } finally {
            setLoading(false);
        }
    };

    const handleClearFilters = async () => {
        setFilterValues(EMPTY_FILTERS);
        setFiltersApplied(false);
        setLoading(true);
        setError(null);          // clear a previous failure
        setLoadMoreError(false); // a fresh search starts from page 0
        try {
            await doSearch({});
        } catch {
            setError('couldNotLoadRoommates'); // i18n key, translated at render
        } finally {
            setLoading(false);
        }
    };

    // action cell: not owner / myself -> nothing, ongoing -> open thread,
    // anything else -> start or restart (backend enforces the decline cooldown)
    const renderAction = (roommate: RoommateSearch) => {
        if (!isOwner || !houseId || roommate.id === roommateId) return null;

        const inq = inquiryByRoommate.get(roommate.id);

        if (inq && (inq.status === InquiryStatus.PENDING || inq.status === InquiryStatus.OPEN)) {
            return (
                <Button size="sm" variant="outline" onClick={() => navigate(`/inquiries/${inq.id}`)}>
                    {t('viewConversation')}
                </Button>
            );
        }

        // owner already has one house: no house picker needed
        return <InquiryModal houseId={houseId} recipientId={roommate.id}/>;
    };

    // Sort
    const sortedRoommates = sortByRating
        ? [...roommates].sort((a, b) => (scores[b.id] ?? 0) - (scores[a.id] ?? 0))
        : roommates;

    //render

    return (
        <Layout>
            <div className="bg-slate-100 p-6 pb-16">
                <div className="max-w-3xl mx-auto flex flex-col gap-6">
                    <h1 className="text-2xl font-bold text-slate-800">{t('searchRoommates')}</h1>

                    <RoommateFilterPanel
                        values={filterValues}
                        onChange={setFilterValues}
                        onSearch={handleSearch}
                        onClear={handleClearFilters}
                        loading={loading}
                        filtersApplied={filtersApplied}
                    />

                    {roommates.length > 0 && (
                        <div className="flex justify-end">
                            <Button size="sm" variant="outline"
                                    onClick={() => setSortByRating(prev => !prev)}>
                                {sortByRating ? t('defaultOrder') : t('sortByRating')} ⭐
                            </Button>
                        </div>
                    )}

                    {/* error OR table, never both (same as SearchHousesPage) */}
                    {error ? (
                        <p className="text-slate-600 text-center py-8" role="alert">{t(error)}</p>
                    ) : (
                        <PageTable
                            tableId="search-roommates-table"
                            title={t('results')}
                            color="indigo"
                            columns={[t('firstname'), t('gender'), t('characteristics'), t('rating'), ""]}
                            isEmpty={roommates.length === 0}
                            emptyMessage={t('noRoommatesFound')}
                            maxHeight="400px"
                            onLoadMore={loadMore}
                            hasMore={hasMore}
                            loadingMore={loadingMore}
                        >
                            {sortedRoommates.map(roommate => {
                                const avatarUrl = AVATARS.find(a => a.id === roommate.avatarId)?.url;
                                return (
                                    <tr key={roommate.id} id={`roommate-${roommate.id}`}>
                                        <td className="px-5 py-3 font-medium text-slate-700">
                                            <div className="flex items-center gap-2">
                                                {avatarUrl ? (
                                                    <img src={avatarUrl} alt=""
                                                         className="w-8 h-8 rounded-full object-cover"/>
                                                ) : (
                                                    <div className="w-8 h-8 rounded-full bg-slate-200"/>
                                                )}
                                                <span>{roommate.firstname}</span>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3 text-slate-500">{t(roommate.gender)}</td>
                                        <td className="px-5 py-3">
                                            <RoommateCharacteristics profile={profiles[roommate.id]}/>
                                        </td>
                                        <td className="px-5 py-3 text-slate-500">
                                            {scores[roommate.id] ? `⭐ ${scores[roommate.id].toFixed(1)}` : '—'}
                                        </td>
                                        <td className="px-5 py-3 text-right">
                                            {renderAction(roommate)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </PageTable>
                    )}

                    {/* next page failed: auto-loading stops (no request loop), the loaded results stay */}
                    {loadMoreError && (
                        <InlineError
                            message={t('couldNotLoadRoommates')}
                            onRetry={() => {
                                setLoadMoreError(false);
                                setHasMore(true);
                            }} // re-enables infinite scroll
                        />
                    )}

                    <div className="flex justify-start">
                        <Button variant="outline" onClick={() => navigate('/invitations')}>
                            {t('back')}
                        </Button>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default SearchRoommatesPage;