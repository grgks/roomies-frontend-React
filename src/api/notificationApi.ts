import axiosInstance from '@/services/axiosInstance';

// single source of truth: mirrors backend NotificationType enum
export type NotificationType =
    | 'NEW_MESSAGE' | 'NEW_INVITATION' | 'NEW_EXPENSE_SPLIT' | 'EXPENSE_SPLIT_REOPENED'
    | 'NEW_INQUIRY' | 'INQUIRY_ACCEPTED' | 'INQUIRY_MESSAGE';

export interface NotificationDTO {
    id: number;
    type: NotificationType;
    message: string;
    referenceId: number;
    isRead: boolean;
    createdAt: string;
}

export const getMyNotifications = async (): Promise<NotificationDTO[]> => {
    const res = await axiosInstance.get('/api/notifications');
    return res.data;
};

export const getUnreadCount = async (): Promise<number> => {
    const res = await axiosInstance.get('/api/notifications/unread-count');
    return res.data;
};

export const markAsRead = async (id: number): Promise<void> => {
    await axiosInstance.put(`/api/notifications/${id}/read`);
};

export const markAllAsRead = async (): Promise<void> => {
    await axiosInstance.put('/api/notifications/read-all');
};