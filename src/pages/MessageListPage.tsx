import { useEffect, useState } from 'react';
import Layout from '@/components/Layout';
import { useNavigate } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import LoadingSpinner from '@/components/LoadSpinner';
import SendMessageModal from '@/components/SendMessageModal';
import {getMessagesByHouseId, getMyUnreadMessage} from '@/api/messageApi';
import { getActiveRoommates } from '@/api/roommateApi';
import type { Message, Roommate } from '@/types';
import {useTranslation} from "react-i18next";
import usePageTitle from "@/hooks/usePageTitle.ts";
import { NoHouseCard } from "@/components/NoHouseActions.tsx";

const MessageListPage = () => {
    const { t } = useTranslation();
    const { houseId, roommateId } = useAuth();
    const navigate = useNavigate();

    const [houseMessages, setHouseMessages] = useState<Message[]>([]);
    const [roommates, setRoommates] = useState<Roommate[]>([]);
    const [loading, setLoading] = useState(true);

    const [unreadByRoommate, setUnreadByRoommate] = useState<Set<number>>(new Set());
    const [hasUnreadHouse, setHasUnreadHouse] = useState(false);
    const [error, setError] = useState<string | null>(null); // i18n key, translated at render

    usePageTitle(t('messages'))

    useEffect(() => {
        // no house yet is a normal state, not an error: the no-house card is rendered below
        if (!houseId) {
            setLoading(false);
            return;
        }
        const fetchData = async () => {
            try {
                const [msgs, rms, unread] = await Promise.all([
                    getMessagesByHouseId(houseId),
                    getActiveRoommates(),
                    getMyUnreadMessage(),
                ]);
                setHouseMessages(msgs);
                // Check for unread house messages
                const lastSeenId = localStorage.getItem(`lastSeenHouseMsg_${houseId}`);
                const latestMsg = msgs[msgs.length - 1];
                if (latestMsg && (!lastSeenId || latestMsg.id > Number(lastSeenId))) {
                    setHasUnreadHouse(true);
                }
                setRoommates(rms.filter(r => r.id !== roommateId));
                const unreadIds = new Set(unread.map(m => m.senderId));
                setUnreadByRoommate(unreadIds);
            } catch {
                // store the i18n key, translate at render: follows a language switch
                setError('couldNotLoadMessages');
            } finally {
                setLoading(false);
            }
        };
        void fetchData(); // errors handled above
    }, [houseId, roommateId]); // roommateId: used to filter the user out of the list

    if (loading) return <LoadingSpinner />;

    // no house yet: same page background, the shared no-house card (same as Roommates / Expenses / Tasks)
    if (!houseId) {
        return (
            <Layout>
                <div className="bg-emerald-200 px-6 pb-20 min-h-screen">
                    <div className="max-w-3xl mx-auto flex flex-col gap-6">
                        <h1 className="text-2xl font-bold text-slate-800">{t('messages')}</h1>
                        <NoHouseCard />
                    </div>
                </div>
            </Layout>
        );
    }

    // real failure (network, 5xx): show an error instead of a misleading "no messages yet"
    if (error) {
        return (
            <Layout>
                <div className="min-h-screen bg-emerald-200 flex items-center justify-center">
                    <p className="text-slate-600 text-lg">{t(error)}</p>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="bg-emerald-200 px-6 pb-20 min-h-screen">
                <div className="max-w-3xl mx-auto flex flex-col gap-6">
                    <h1 className="text-2xl font-bold text-slate-800">{t('messages')}</h1>

                    {/* House Chat */}

                    <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                {hasUnreadHouse && (
                                    <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                                )}
                                <h2 className="text-lg font-bold text-slate-800">🏠 {t('houseChat')}</h2>
                            </div>
                            <SendMessageModal
                                houseId={houseId}
                                onMessageSent={msg => setHouseMessages(prev => [...prev, msg])}
                            />
                        </div>
                        {houseMessages.length === 0 ? (
                            <p className="text-slate-400 text-sm">{t('noMessagesYet')}.</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {houseMessages.slice(-3).map(msg => (
                                    <div key={msg.id} className="flex justify-between items-center text-sm border-b pb-2">
                                        <span className="text-slate-600 font-medium">{msg.senderFullName}</span>
                                        <span className="text-slate-400 truncate max-w-xs">{msg.content}</span>
                                    </div>

                                ))}
                                <button
                                    className="text-indigo-500 text-sm hover:underline text-right"
                                    onClick={() => navigate(`/messages/house/${houseId}`)}
                                >
                                    {t('viewAll')} →
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Private Messages */}
                    <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col gap-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-800">💬 {t('privateMessages')}</h2>
                            <SendMessageModal
                                houseId={houseId}
                                roommates={roommates}
                                onMessageSent={() => {}}
                            />
                        </div>
                        {roommates.length === 0 ? (
                            <p className="text-slate-400 text-sm">{t('noRoommatesYet')}</p>
                        ) : (
                            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                                {roommates.map(roommate => (
                                    <div
                                        key={roommate.id}
                                        className="flex items-center justify-between border-b pb-2"
                                    >
                                        <div className="flex items-center gap-2">
                                            {unreadByRoommate.has(roommate.id) && (
                                                <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                                            )}
                                        <span className="text-sm font-medium text-slate-700">
                                            {roommate.firstname} {roommate.lastname}
                                        </span>
                                        </div>
                                        <button
                                            className="text-indigo-500 text-sm hover:underline"
                                            onClick={() => navigate(`/messages/private/${roommate.id}`)}
                                        >
                                            {t('view')} →
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </div>
            </div>
        </Layout>
    );
};

export default MessageListPage;