import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
    getMyIncomingInvitations,
    getMyOutgoingInvitations,
    acceptInvitation,
    rejectInvitation,
    cancelInvitation,
} from '@/api/invitationApi';
import type { Invitation, Roommate } from '@/types';
import useAuth from '@/hooks/useAuth';
import LoadingSpinner from '@/components/LoadSpinner';
import PageTable from '@/components/PageTable';
import { Info } from 'lucide-react';
import { getAverageScoreForRoommateIdByCategory } from '@/api/ratingApi';
import RatingInfoModal from '@/components/RatingInfoModal';
import { getHouse, getMyHouse } from '@/api/houseApi';
import { useTranslation } from 'react-i18next';
import InlineError from '@/components/InlineError';

const statusColor = (status: string) => {
    if (status === 'ACCEPTED') return 'text-green-600 font-medium';
    if (status === 'REJECTED') return 'text-red-500 font-medium';
    if (status === 'CANCELLED') return 'text-slate-400 font-medium';
    return 'text-yellow-500 font-medium';
};

const InvitationsTab = () => {
    const { t } = useTranslation();
    const { houseId, roommateId, refreshAuth } = useAuth();

    const [houseOwnerId, setHouseOwnerId] = useState<number | null>(null);
    const [incoming, setIncoming] = useState<Invitation[]>([]);
    const [outgoing, setOutgoing] = useState<Invitation[]>([]);
    const [loading, setLoading] = useState(true);
    const [acting, setActing] = useState<number | null>(null);
    const navigate = useNavigate();

    const [selectedRoommate, setSelectedRoommate] = useState<Roommate | null>(null);
    const [categoryScores, setCategoryScores] = useState<Record<string, number>>({});
    const [selectedHouseRating, setSelectedHouseRating] = useState<number | null>(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [isFull, setIsFull] = useState(false);
    const [selectedHouseId, setSelectedHouseId] = useState<number | null>(null);
    const [loadError, setLoadError] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);                        // bumped by "Try again" to re-run the load
    const [actionError, setActionError] = useState<string | null>(null); // i18n key: accept / reject / cancel failed

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);    // spinner again on "Try again"
            setLoadError(false); // clear a previous failure
            try {
                const [inc, out] = await Promise.all([
                    getMyIncomingInvitations({ pageSize: 100 }),
                    getMyOutgoingInvitations({ pageSize: 100 }),
                ]);
                setIncoming(inc.reverse());
                setOutgoing(out.reverse());

                // house info is secondary: on failure keep the defaults (not owner, not full) so inviting stays disabled
                if (houseId) {
                    try {
                        const myHouse = await getMyHouse();
                        // null = stale houseId: same safe defaults
                        if (myHouse) {
                            setHouseOwnerId(myHouse.ownerId);
                            setIsFull((myHouse.currentRoommates ?? 0) >= (myHouse.numOfRooms ?? Infinity));
                        }
                    } catch (err) {
                        console.error('Could not load house for invitations', err);
                    }
                }
            } catch (err) {
                // invitations failed (network, 5xx): inline error with "Try again", not misleading empty tables
                console.error('Could not load invitations', err);
                setLoadError(true);
            } finally {
                setLoading(false);
            }
        };
        void fetchData(); // errors handled above
    }, [houseId, reloadKey]); // houseId: owner / full checks; reloadKey: bumped by "Try again"

    const handleAccept = async (id: number) => {
        setActing(id);
        setActionError(null); // clear a previous failure on a new attempt
        try {
            await acceptInvitation(id);
            await refreshAuth();
            setIncoming(prev => prev.map(i => i.id === id ? { ...i, status: 'ACCEPTED' } : i));
            void navigate('/house');
        } catch {
            setActionError('somethingWentWrong');
        } finally {
            setActing(null);
        }
    };

    const handleReject = async (id: number) => {
        setActing(id);
        setActionError(null); // clear a previous failure on a new attempt
        try {
            await rejectInvitation(id);
            setIncoming(prev => prev.map(i => i.id === id ? { ...i, status: 'REJECTED' } : i));
        } catch {
            setActionError('somethingWentWrong');
        } finally {
            setActing(null);
        }
    };

    const handleCancel = async (id: number) => {
        setActing(id);
        setActionError(null); // clear a previous failure on a new attempt
        try {
            await cancelInvitation(id);
            setOutgoing(prev => prev.map(i => i.id === id ? { ...i, status: 'CANCELLED' } : i));
        } catch {
            setActionError('somethingWentWrong'); // generic: no assumption about the backend status
        } finally {
            setActing(null);
        }
    };

    const handleOpenRatingModal = async (roommateId: number, name: string, invHouseId: number) => {
        setSelectedRoommate({ id: roommateId, firstname: name, lastname: '' } as Roommate);
        setModalOpen(true);
        setSelectedHouseId(invHouseId !== houseId ? invHouseId : null);
        try {
            const cats = await getAverageScoreForRoommateIdByCategory(roommateId);
            setCategoryScores(cats);

            if (invHouseId !== houseId) {
                const house = await getHouse(invHouseId);
                setSelectedHouseRating(house.averageRating ?? null);
            } else {
                setSelectedHouseRating(null);
            }
        } catch {
            setCategoryScores({});
            setSelectedHouseRating(null);
        }
    };

    if (loading) return <LoadingSpinner fullScreen={false} />;

    // invitations failed to load: inline error inside the tab, not misleading empty tables (same as InquiriesTab)
    if (loadError) {
        return <InlineError message={t('couldNotLoadData')} onRetry={() => setReloadKey(k => k + 1)} />;
    }

    const isOwner = roommateId === houseOwnerId;

    return (
        <>
            {/* Top - Invite */}
            <div className="bg-slate-200 rounded-2xl shadow-md p-4 flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                    <h2 className="text-base font-bold text-slate-800">{t('inviteARoommate')}</h2>
                    <p className="text-sm text-slate-600">
                        {isFull ? t('yourHouseIsFull') : isOwner ? t('searchForARoommateToInviteToYourHouse') : ''}
                    </p>
                </div>
                <Button onClick={() => navigate('/roommates/search')} disabled={!isOwner || isFull}>
                    {t('searchRoommate')}
                </Button>
            </div>

            {/* accept / reject / cancel failed: the invitation keeps its status, the user can press again */}
            {actionError && (
                <p className="text-sm text-red-600" role="alert">{t(actionError)}</p>
            )}

            {/* Tables */}
            <div className="flex flex-col md:flex-row gap-6">
                {/* Incoming */}
                <div className="flex-1">
                    <PageTable
                        tableId="incoming-invitations-table"
                        title={t('incoming')}
                        color="indigo"
                        columns={[t('from'), t('house'), t('area'), t('status'), '', '']}
                        isEmpty={incoming.length === 0}
                        emptyMessage={t('noIncomingInvitations')}
                        maxHeight="500px"
                    >
                        {incoming.map(inv => (
                            <tr key={inv.id} id={`incoming-${inv.id}`}>
                                <td className="px-5 py-3 text-slate-700 font-medium">{inv.senderFullName}</td>
                                <td className="px-5 py-3 text-slate-500">{inv.houseAddress}</td>
                                <td className="px-5 py-3 text-slate-500">{inv.houseArea}</td>
                                <td className={`px-5 py-3 ${statusColor(inv.status)}`}>{t(inv.status)}</td>
                                <td className="px-5 py-3 text-right">
                                    {inv.status === 'PENDING' && (
                                        <div className="flex gap-2 justify-end">
                                            <Button
                                                size="sm"
                                                disabled={acting === inv.id}
                                                onClick={() => handleAccept(inv.id)}
                                            >
                                                {t('accept')}
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="destructive"
                                                disabled={acting === inv.id}
                                                onClick={() => handleReject(inv.id)}
                                            >
                                                {t('reject')}
                                            </Button>
                                        </div>
                                    )}
                                </td>
                                <td className="px-5 py-3 text-slate-500">
                                    <button
                                        className="ml-2 text-indigo-400 hover:text-indigo-600"
                                        onClick={() => handleOpenRatingModal(inv.senderId, inv.senderFullName, inv.houseId)}
                                    >
                                        <Info size={18} strokeWidth={2.75} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </PageTable>
                </div>

                <RatingInfoModal
                    open={modalOpen}
                    onOpenChange={setModalOpen}
                    firstname={selectedRoommate?.firstname}
                    lastname={selectedRoommate?.lastname}
                    categoryScores={categoryScores}
                    houseRating={selectedHouseRating}
                    houseId={selectedHouseId}
                    roommateId={selectedRoommate?.id ?? null}
                />

                {/* Outgoing */}
                <div className="flex-1">
                    <PageTable
                        tableId="outgoing-invitations-table"
                        title={t('outgoing')}
                        color="indigo"
                        columns={[t('to'), t('house'), t('area'), t('status'), '']}
                        isEmpty={outgoing.length === 0}
                        emptyMessage={t('noOutgoingInvitations')}
                        maxHeight="500px"
                    >
                        {outgoing.map(inv => (
                            <tr key={inv.id} id={`outgoing-${inv.id}`}>
                                <td className="px-5 py-3 text-slate-700 font-medium">{inv.receiverFullName}</td>
                                <td className="px-5 py-3 text-slate-500">{inv.houseAddress}</td>
                                <td className="px-5 py-3 text-slate-500">{inv.houseArea}</td>
                                <td className={`px-5 py-3 ${statusColor(inv.status)}`}>{t(inv.status)}</td>
                                <td className="px-5 py-3 text-right">
                                    {inv.status === 'PENDING' && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            disabled={acting === inv.id}
                                            onClick={() => handleCancel(inv.id)}
                                        >
                                            {t('cancel')}
                                        </Button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </PageTable>
                </div>
            </div>
        </>
    );
};

export default InvitationsTab;