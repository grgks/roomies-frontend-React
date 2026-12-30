import { createContext } from 'react';

interface AuthContextType {
    isAuthenticated: boolean;
    isLoading: boolean;
    isDeactivated: boolean; // valid Keycloak login, but the account is closed in our database
    userEmail: string | undefined;
    hasRoommate: boolean | null;
    roommateId: number | null;
    houseId: number | null;
    avatarId: string | null;
    isAdmin: boolean;
    isSuperAdmin: boolean;
    login: (returnTo?: string) => void;
    logout: () => void;
    refreshAuth: () => Promise<void>;
    setAvatarId: (avatarId: string) => void; // after an avatar change: the Header updates without a new login
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
export type { AuthContextType };