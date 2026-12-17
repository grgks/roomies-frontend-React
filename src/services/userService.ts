import {getMe, updateAvatar} from '../api/userApi';
import type {User} from '@/types/';

// Try to get user - if 404, user doesn't exist yet (will be created in CompleteProfilePage)
export const initializeUser = async (): Promise<User | null> => {
    try {
        return await getMe();
    } catch {
        return null;  // user not in DB yet
    }};


export const updateUserAvatar = async (avatarId: string): Promise<User> => {
    return await updateAvatar(avatarId);
};