import { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import useAuth from '@/hooks/useAuth';
import LoadingSpinner from '@/components/LoadSpinner';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { getInquiry, getInquiryMessages, sendInquiryMessage, acceptInquiry, declineInquiry } from '@/api/inquiryApi';
import { sendInvitation } from '@/api/invitationApi';
import type { Inquiry, Message } from '@/types';
import { InquiryStatus } from '@/types/enums';
import { useTranslation } from 'react-i18next';
import useNotifications from '@/hooks/useNotifications';
import axios from 'axios';

const InquiryChatPage = () => {
    const { t } = useTranslation();
    const { id } = useParams();
    const { roommateId, houseId } = useAuth();
    const navigate = useNavigate();
    const { notifications } = useNotifications();

    const [inquiry, setInquiry] = useState<Inquiry | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [acting, setActing] = useState(false);
    const [invited, setInvited] = useState(false);
    const [actionError, setActionError] = useState<string | null>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const [error, setError] = useState<string | null>(null); // i18n key: the first load failed (not 403/404)
    const hasLoadedRef = useRef(false); // true after the first successful load: later failures are live refreshes

    const inquiryId = Number(id);

    // live refresh: notifications already arrive over WebSocket. When one concerns
    // this thread (new message, accepted, reopened) the count changes and the thread reloads
    const threadNotifCount = notifications.filter(n =>
        n.referenceId === inquiryId &&
        (n.type === 'INQUIRY_MESSAGE' || n.type === 'INQUIRY_ACCEPTED' || n.type === 'NEW_INQUIRY')
    ).length;

    useEffect(() => {
        const fetchData = async () => {
            try {
                // malformed URL (e.g. /inquiries/abc): redirect like a 404, without calling the backend
                if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
                    void navigate('/invitations');
                    return; // finally still runs
                }
                // 403/404 land in catch: not my conversation, or it no longer exists.
                // parallel: the two calls don't depend on each other
                const [found, thread] = await Promise.all([
                    getInquiry(inquiryId),
                    getInquiryMessages(inquiryId),
                ]);
                // status reloads too: an accept from the other side unlocks the input
                setInquiry(found);
                setMessages(thread);
                hasLoadedRef.current = true;
            } catch (err) {
                const status = axios.isAxiosError(err) ? err.response?.status : undefined;
                if (status === 403 || status === 404) {
                    // not my conversation, or it no longer exists
                    void navigate('/invitations');
                } else if (hasLoadedRef.current) {
                    // a live refresh failed (network blip): keep the user in the chat with what is loaded,
                    // the next notification reloads it. Redirecting here would lose the text being typed
                    console.error('Could not refresh inquiry thread', err);
                } else {
                    // first load failed (network, 5xx): show an error instead of redirecting
                    setError('couldNotLoadMessages');
                }
            } finally {
                setLoading(false);
            }
        };
        void fetchData(); // errors handled above
    }, [inquiryId, threadNotifCount, navigate]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async () => {
        if (!content.trim()) return;
        setSending(true);
        setActionError(null);
        try {
            const msg = await sendInquiryMessage(inquiryId, { content });
            setMessages(prev => [...prev, msg]);
            setContent('');
        } catch {
            // e.g. the inquiry was closed meanwhile; the typed text is kept
            setActionError(t('somethingWentWrong'));
        } finally {
            setSending(false);
        }
    };

    // shared wrapper for accept/decline/invite: one busy flag, one error banner
    const runAction = async (action: () => Promise<void>) => {
        setActing(true);
        setActionError(null);
        try {
            await action();
        } catch {
            // e.g. already answered from another device, house full, invitation pending
            setActionError('somethingWentWrong'); // i18n key, translated at render
        } finally {
            setActing(false);
        }
    };

    const handleAccept = () => runAction(async () => {
        setInquiry(await acceptInquiry(inquiryId));
    });

    const handleDecline = () => runAction(async () => {
        setInquiry(await declineInquiry(inquiryId));
    });

    const handleInvite = () => runAction(async () => {
        if (!inquiry) return;
        // owner invites the other participant
        const otherId = inquiry.initiatorId === roommateId
            ? inquiry.recipientId
            : inquiry.initiatorId;
        await sendInvitation({ receiverId: otherId, houseId: inquiry.houseId });
        setInvited(true);
    });

    // time follows the selected language, same as MessageViewPage
    const currentLocale = t("locale") !== "locale" ? t("locale") : undefined;
    const formatTime = (dateStr: string) =>
        new Date(dateStr).toLocaleTimeString(currentLocale, { hour: '2-digit', minute: '2-digit' });

    if (loading) return <LoadingSpinner />;

    // first load failed for a reason other than 403/404 (network, 5xx): same full-page message as the other pages
    if (error) {
        return (
            <Layout>
                <div className="min-h-screen bg-slate-100 flex items-center justify-center">
                    <p className="text-slate-600 text-lg">{t(error)}</p>
                </div>
            </Layout>
        );
    }

    if (!inquiry) return null; // only while redirecting after a 403/404

    const isRecipient = inquiry.recipientId === roommateId;
    const isInitiator = inquiry.initiatorId === roommateId;
    const otherName = isInitiator ? inquiry.recipientFirstname : inquiry.initiatorFirstname;

    // every inquiry involves the owner; the participant whose house this is, is the owner
    const iAmOwner = houseId === inquiry.houseId;

    // PENDING: initiator already sent the opening message, nobody writes until accepted
    const canWrite = inquiry.status === InquiryStatus.OPEN;

    const isReadOnly =
        inquiry.status === InquiryStatus.DECLINED || inquiry.status === InquiryStatus.CLOSED;


    // the one who declined can undo it at any time (accidental click or change of mind)
    const canUndoDecline = inquiry.status === InquiryStatus.DECLINED && isRecipient;

    return (
        <Layout>
            <div className="bg-slate-100 px-6 pt-5">
                <div className="max-w-2xl mx-auto flex flex-col gap-4">

                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-xl font-bold text-slate-800">{otherName}</h1>
                            <p className="text-sm text-slate-500">
                                {inquiry.houseAddress} · {inquiry.areaName}
                            </p>
                        </div>
                        <Button className="bg-purple-300" variant="outline" size="sm"
                                onClick={() => navigate('/invitations')}>
                            {t('back')}
                        </Button>
                    </div>

                    {/* PENDING - recipient decides */}
                    {inquiry.status === InquiryStatus.PENDING && isRecipient && (
                        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-4">
                            <p className="text-sm text-amber-800">{t('pendingInquiryMessage')}</p>
                            <div className="flex gap-2">
                                <Button size="sm" disabled={acting} onClick={handleAccept}>
                                    {t('accept')}
                                </Button>
                                <Button size="sm" variant="destructive" disabled={acting} onClick={handleDecline}>
                                    {t('decline')}
                                </Button>
                            </div>
                        </div>
                    )}

                    {/* PENDING - initiator waits */}
                    {inquiry.status === InquiryStatus.PENDING && isInitiator && (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                            <p className="text-sm text-slate-600">{t('waitingForResponseMessage')}</p>
                        </div>
                    )}

                    {/* DECLINED - the decliner sees an undo */}
                    {canUndoDecline && (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
                            <p className="text-sm text-slate-500">{t('youDeclinedMessage')}</p>
                            <Button size="sm" disabled={acting} onClick={handleAccept}>
                                {t('accept')}
                            </Button>
                        </div>
                    )}

                    {/* DECLINED for the declined side, CLOSED for both - read only */}
                    {isReadOnly && !canUndoDecline && (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                            <p className="text-sm text-slate-500">
                                {inquiry.status === InquiryStatus.DECLINED
                                    ? t('inquiryDeclinedMessage')
                                    : t('inquiryClosedMessage')}
                            </p>
                        </div>
                    )}

                    {/* action failed: status may have changed meanwhile */}
                    {actionError && (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                            <p className="text-sm text-red-600" role="alert">{t(actionError)}</p>
                        </div>
                    )}

                    {/* Messages */}
                    <div className="bg-white rounded-2xl shadow-md p-4 flex flex-col gap-3 h-[40vh] overflow-y-auto">
                        {messages.length === 0 ? (
                            <p className="text-slate-400 text-sm text-center mt-8">{t('noMessagesYet')}.</p>
                        ) : (
                            messages.map(msg => {
                                const isMine = msg.senderId === roommateId;
                                return (
                                    <div
                                        key={msg.id}
                                        className={`flex flex-col max-w-[75%] ${isMine ? 'self-end items-end' : 'self-start items-start'}`}
                                    >
                                        {/* firstname only, consistent with InquiryReadOnlyDTO */}
                                        {!isMine && (
                                            <span className="text-xs text-slate-400 mb-1">{otherName}</span>
                                        )}
                                        <div className={`px-4 py-2 rounded-2xl text-sm ${
                                            isMine
                                                ? 'bg-indigo-600 text-white rounded-br-none'
                                                : 'bg-slate-100 text-slate-800 rounded-bl-none'
                                        }`}>
                                            {msg.content}
                                        </div>
                                        <span className="text-xs text-slate-400 mt-1">{formatTime(msg.createdAt)}</span>
                                    </div>
                                );
                            })
                        )}
                        <div ref={bottomRef} />
                    </div>

                    {/* Input - OPEN only */}
                    {canWrite && (
                        <div className="bg-white rounded-2xl shadow-md p-4 flex gap-3 items-end">
                            <textarea
                                className="flex-1 border rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
                                rows={2}
                                maxLength={3000}
                                placeholder={t('writeAMessage')}
                                value={content}
                                onChange={e => setContent(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        void handleSend(); // handleSend catches its own errors (sets actionError)
                                    }
                                }}
                            />
                            <Button disabled={sending || !content.trim()} onClick={handleSend}>
                                <Send size={16} />
                            </Button>
                        </div>
                    )}

                    {/* Invite - owner only, OPEN only */}
                    {inquiry.status === InquiryStatus.OPEN && iAmOwner && (
                        <div className="flex justify-center pb-6">
                            <Button variant="outline" disabled={acting || invited} onClick={handleInvite}>
                                {invited ? t('invitationSent') : t('inviteToHouse')}
                            </Button>
                        </div>
                    )}

                </div>
            </div>
        </Layout>
    );
};

export default InquiryChatPage;