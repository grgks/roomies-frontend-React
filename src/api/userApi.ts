import axiosInstance from '../services/axiosInstance';
import type { User,  UserUpdate, UserInsert} from '@/types';

// POST /api/users/me - sync user with backend after first login
export const syncCreateUser = async (data: UserInsert): Promise<User> => {
    const response = await axiosInstance.post('/api/users/me', data);
    return response.data;
};

// GET /api/users/me - get current user
export const getMe = async (): Promise<User> => {
    const response = await axiosInstance.get('/api/users/me');
    return response.data;
};

// DELETE /api/users/me — soft delete current user
export const deleteMe = async (): Promise<void> => {
    await axiosInstance.delete('/api/users/me');
};

// DELETE /api/users/me/permanent - erase the account for good (GDPR), needs a login of the last 5 minutes.
// 403: old login, admin, or account closed by an admin
export const deleteMePermanently = async (): Promise<void> => {
    await axiosInstance.delete('/api/users/me/permanent');
};

//UPDATE /api/users/me - update current user
export const updateMe = async (data: UserUpdate): Promise<User> => {
    const response = await axiosInstance.put('/api/users/me', data);
    return response.data;
}

//PUT /api/users/me/reactivate - User reactivated themselves
export const reactivateMe = async (): Promise<User> => {
    const response =  await axiosInstance.put('/api/users/me/reactivate');
    return response.data;
}

// PATCH /api/users/me/avatar - update avatar
export const updateAvatar = async (avatarId: string): Promise<User> => {
    const response = await axiosInstance.patch('/api/users/me/avatar', { avatarId });
    return response.data;
};