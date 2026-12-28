import { createContext } from 'react';
import type { NotificationType } from '@/api/notificationApi';

export interface Notification {
    id: number | null;
    type: NotificationType;
    message: string;
    referenceId: number;
    isRead: boolean;
    createdAt: string;
}

interface NotificationContextType {
    notifications: Notification[];
    unreadCount: number;
    markAsRead: (id: number) => void;
    markAllAsRead: () => void;
}

export const NotificationContext = createContext<NotificationContextType | undefined>(undefined);