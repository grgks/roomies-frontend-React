import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyInquiries } from '@/api/inquiryApi';
import { getAverageScoreForRoommateId } from '@/api/ratingApi';
import { getRoommateProfile, getHouseProfile } from '@/api/searchApi';
import { getHouse } from '@/api/houseApi';
import HouseCharacteristics from '@/components/HouseCharacteristics';
import type { Inquiry } from '@/types';
import type { RoommateProfile, HouseProfile } from '@/types/searchSchemas';
import { InquiryStatus } from '@/types/enums';
import useAuth from '@/hooks/useAuth';
import PageTable from '@/components/PageTable';
import RoommateCharacteristics from '@/components/RoommateCharacteristics';
import { useTranslation } from 'react-i18next';
import InlineError from '@/components/InlineError';
import LoadingSpinner from "@/components/LoadSpinner.tsx";

// enum instead of string literals: a typo is caught by TypeScript, same as the rest of the file
const statusColor = (status: string) => {
    if (status === InquiryStatus.OPEN) return 'text-green-600 font-medium';
    if (status === InquiryStatus.DECLINED) return 'text-red-500 font-medium';
    if (status === InquiryStatus.CLOSED) return 'text-slate-400 font-medium';
    return 'text-yellow-500 font-medium'; // PENDING
};

const InquiriesTab = () => {
    const { t } = useTranslation();
    const { roommateId, houseId } = useAuth();
    const navigate = useNavigate();

    const [inquiries, setInquiries] = useState<Inquiry[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0); // bumped by "Try again" to re-run the load

    // details of the people awaiting my decision, keyed by roommate id
    const [scores, setScores] = useState<Record<number, number>>({});
    const [profiles, setProfiles] = useState<Record<number, RoommateProfile>>({});

    // house details when the owner is the one asking, keyed by house id
    const [houseRatings, setHouseRatings] = useState<Record<number, number>>({});
    const [houseProfiles, setHouseProfiles] = useState<Record<number, HouseProfile>>({});

    useEffect(() => {
        const load = async () => {
            setLoading(true);    // spinner again on "Try again"
            setLoadError(false); // clear a previous failure
            try {
                const list = await getMyInquiries();
                setInquiries(list);

                // only requests awaiting MY response: that's where the decision is made
                const awaitingMe = list.filter(
                    inq => inq.status === InquiryStatus.PENDING && inq.recipientId === roommateId
                );

                // the person asking, roommate or owner: always shown
                const personIds = [...new Set(awaitingMe.map(inq => inq.initiatorId))];

                // the house too, when the owner is asking: it is not my own house
                const houseIds = [...new Set(awaitingMe
                    .filter(inq => inq.houseId !== houseId)
                    .map(inq => inq.houseId))];

                // allSettled: a missing profile or rating must not hide the whole list
                const [scoreResults, profileResults, houseResults, houseProfileResults] = await Promise.all([
                    Promise.allSettled(personIds.map(id => getAverageScoreForRoommateId(id))),
                    Promise.allSettled(personIds.map(id => getRoommateProfile(id))),
                    Promise.allSettled(houseIds.map(id => getHouse(id))),
                    Promise.allSettled(houseIds.map(id => getHouseProfile(id))),
                ]);

                const scoreMap: Record<number, number> = {};
                const profileMap: Record<number, RoommateProfile> = {};
                personIds.forEach((id, i) => {
                    const s = scoreResults[i];
                    if (s.status === 'fulfilled') scoreMap[id] = s.value;
                    const p = profileResults[i];
                    if (p.status === 'fulfilled' && p.value) profileMap[id] = p.value;
                });

                const houseRatingMap: Record<number, number> = {};
                const houseProfileMap: Record<number, HouseProfile> = {};
                houseIds.forEach((id, i) => {
                    const h = houseResults[i];
                    if (h.status === 'fulfilled' && h.value.averageRating != null) {
                        houseRatingMap[id] = h.value.averageRating;
                    }
                    const hp = houseProfileResults[i];
                    if (hp.status === 'fulfilled' && hp.value) houseProfileMap[id] = hp.value;
                });

                setScores(scoreMap);
                setProfiles(profileMap);
                setHouseRatings(houseRatingMap);
                setHouseProfiles(houseProfileMap);
            } catch (err) {
                // only getMyInquiries can land here: the details below it use allSettled
                console.error('Could not load inquiries', err);
                setLoadError(true);
            } finally {
                setLoading(false);
            }
        };
        void load(); // errors handled above
    }, [roommateId, houseId, reloadKey]); // reloadKey: bumped by "Try again"

    if (loading) return <LoadingSpinner fullScreen={false} />;

    // getMyInquiries failed: inline error inside the tab, the rest of the page stays usable (same as the admin tabs)
    if (loadError) {
        return <InlineError message={t('couldNotLoadData')} onRetry={() => setReloadKey(k => k + 1)} />;
    }

    // pending where I am the recipient (awaiting MY response)
    const pendingIncoming = inquiries.filter(
        inq => inq.status === InquiryStatus.PENDING && inq.recipientId === roommateId
    );

    // pending where I am the initiator (waiting for their response)
    const pendingOutgoing = inquiries.filter(
        inq => inq.status === InquiryStatus.PENDING && inq.initiatorId === roommateId
    );

    // open conversations
    const open = inquiries.filter(inq => inq.status === InquiryStatus.OPEN);

    // closed/declined (history)
    const closed = inquiries.filter(
        inq => inq.status === InquiryStatus.DECLINED || inq.status === InquiryStatus.CLOSED
    );

    const otherId = (inq: Inquiry) =>
        inq.initiatorId === roommateId ? inq.recipientId : inq.initiatorId;

    const otherName = (inq: Inquiry) =>
        inq.initiatorId === roommateId ? inq.recipientFirstname : inq.initiatorFirstname;

    // showDetails: rating + characteristics, only where a decision is pending
    const renderRow = (inq: Inquiry, showDetails = false) => {
        const id = otherId(inq);
        return (
            <tr
                key={inq.id}
                className="cursor-pointer hover:bg-slate-100"
                onClick={() => navigate(`/inquiries/${inq.id}`)}
            >
                <td className="px-5 py-3 text-slate-700 font-medium">
                    <div className="flex flex-col gap-1">
                        {/* the person: roommate when I'm the owner, owner when I'm the roommate */}
                        <div className="flex items-center gap-3 flex-wrap">
                            <span>{otherName(inq)}</span>
                            {showDetails && (
                                <>
                                    <span className="text-xs text-slate-500">
                                        {scores[id] ? `⭐ ${scores[id].toFixed(1)}` : '—'}
                                    </span>
                                    <RoommateCharacteristics profile={profiles[id]} />
                                </>
                            )}
                        </div>
                        {/* owner asking: the house below it, so the roommate sees the full picture */}
                        {showDetails && inq.houseId !== houseId && (
                            <div className="flex items-center gap-3 flex-wrap text-xs text-slate-500">
                                <span>🏠 {t('house')}</span>
                                <span>
                                    {houseRatings[inq.houseId] ? `⭐ ${houseRatings[inq.houseId].toFixed(1)}` : '—'}
                                </span>
                                <HouseCharacteristics profile={houseProfiles[inq.houseId]} />
                            </div>
                        )}
                    </div>
                </td>
                <td className="px-5 py-3 text-slate-500">{inq.houseAddress}</td>
                <td className="px-5 py-3 text-slate-500">{inq.areaName}</td>
                <td className={`px-5 py-3 ${statusColor(inq.status)}`}>{t(inq.status)}</td>
            </tr>
        );
    };

    const columns = [t('with'), t('house'), t('area'), t('status')];

    return (
        <div className="flex flex-col gap-6">
            {/* Pending incoming - need my response */}
            {pendingIncoming.length > 0 && (
                <PageTable
                    tableId="inquiry-pending-incoming"
                    title={t('pendingRequests')}
                    color="rose"
                    columns={columns}
                    isEmpty={false}
                    emptyMessage=""
                    maxHeight="400px"
                >
                    {pendingIncoming.map(inq => renderRow(inq, true))}
                </PageTable>
            )}

            {/* Pending outgoing - waiting for response */}
            {pendingOutgoing.length > 0 && (
                <PageTable
                    tableId="inquiry-pending-outgoing"
                    title={t('waitingForResponse')}
                    color="violet"
                    columns={columns}
                    isEmpty={false}
                    emptyMessage=""
                    maxHeight="400px"
                >
                    {pendingOutgoing.map(inq => renderRow(inq))}
                </PageTable>
            )}

            {/* Open conversations */}
            <PageTable
                tableId="inquiry-open"
                title={t('openConversations')}
                color="indigo"
                columns={columns}
                isEmpty={open.length === 0}
                emptyMessage={t('noOpenConversations')}
                maxHeight="400px"
            >
                {open.map(inq => renderRow(inq))}
            </PageTable>

            {/* History */}
            {closed.length > 0 && (
                <PageTable
                    tableId="inquiry-closed"
                    title={t('closedConversations')}
                    color="blue"
                    columns={columns}
                    isEmpty={false}
                    emptyMessage=""
                    maxHeight="300px"
                >
                    {closed.map(inq => renderRow(inq))}
                </PageTable>
            )}
        </div>
    );
};

export default InquiriesTab;