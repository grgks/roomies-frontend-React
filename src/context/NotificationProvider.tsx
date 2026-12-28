import { useState, useEffect, useCallback } from 'react';
import { connectStomp, disconnectStomp } from '@/services/stompService';
import useAuth from '@/hooks/useAuth';
import { NotificationContext, type Notification } from '@/context/NotificationContext';
import {
    getMyNotifications,
    getUnreadCount,
    markAsRead as apiMarkAsRead,
    markAllAsRead as apiMarkAllAsRead,
    type NotificationDTO,
} from '@/api/notificationApi';

const mapDTO = (dto: NotificationDTO): Notification => ({
    id: dto.id,
    type: dto.type,
    message: dto.message,
    referenceId: dto.referenceId,
    isRead: dto.isRead,
    createdAt: dto.createdAt,
});

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const { isAuthenticated } = useAuth();

    // loads the list and the unread count from the server
    const loadNotifications = useCallback(() => {
        getMyNotifications().then(data => {
            setNotifications(data.map(mapDTO));
        }).catch(() => {});

        getUnreadCount().then(count => {
            setUnreadCount(count);
        }).catch(() => {});
    }, []);

    // initial load, independent of the WebSocket: the list shows even if the connection fails
    useEffect(() => {
        if (isAuthenticated) {
            loadNotifications();
        }
    }, [isAuthenticated, loadNotifications]);

    const handleNotification = useCallback((raw: unknown) => {
        const n = raw as NotificationDTO;
        setNotifications(prev => [mapDTO(n), ...prev]);
        setUnreadCount(prev => prev + 1);
    }, []);

    // loadNotifications runs again on every (re)connect,
    // to bring whatever arrived while the connection was down
    useEffect(() => {
        if (isAuthenticated) {
            connectStomp(handleNotification, loadNotifications);
        }
        return () => {
            disconnectStomp();
        };
    }, [isAuthenticated, handleNotification, loadNotifications]);

    const markAsRead = (id: number) => {
        apiMarkAsRead(id).then(() => {
            setNotifications(prev =>
                prev.map(n => n.id === id ? { ...n, isRead: true } : n)
            );
            setUnreadCount(prev => Math.max(0, prev - 1));
        }).catch(() => {});
    };

    const markAllAsRead = () => {
        apiMarkAllAsRead().then(() => {
            setNotifications(prev =>
                prev.map(n => ({ ...n, isRead: true }))
            );
            setUnreadCount(0);
        }).catch(() => {});
    };

    return (
        <NotificationContext.Provider value={{ notifications, unreadCount, markAsRead, markAllAsRead }}>
            {children}
        </NotificationContext.Provider>
    );
};