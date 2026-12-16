import { useEffect, useState, type ReactNode } from 'react';
import { AuthContext } from './AuthContext.ts';
import keycloak from '../services/keycloakService';
import axiosInstance from "@/services/axiosInstance.ts";
import {initializeUser} from "@/services/userService.ts";
import {getMe} from "@/api/userApi.ts";
import type { KeycloakTokenParsed } from 'keycloak-js';

// JWT exp/iat are absolute epoch seconds, but cookie max-age needs a duration.
// exp - iat: both set by Keycloak, so a wrong clock on the user's device doesn't matter.
// Falls back when a claim is missing or the result is not positive (e.g. offline tokens with exp 0).
const tokenLifetimeSeconds = (parsed: KeycloakTokenParsed | undefined, fallback: number): number => {
    if (!parsed?.exp || !parsed?.iat) return fallback;
    const lifetime = parsed.exp - parsed.iat;
    return lifetime > 0 ? lifetime : fallback;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
    const [hasRoommate, setHasRoommate] = useState<boolean | null>(null);
    const [roommateId, setRoommateId] = useState<number | null>(null);
    const [houseId, setHouseId] = useState<number | null>(null);
    const [avatarId, setAvatarId] = useState<string | null>(null);

    const [isAdmin, setIsAdmin] = useState(false);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);

    useEffect(() => {
        const initAuth = async () => {
            try {
                const authenticated = await Promise.race([
                    keycloak.init({
                        onLoad: 'check-sso',
                        silentCheckSsoRedirectUri:
                            window.location.origin + '/silent-check-sso.html',
                        pkceMethod: 'S256',
                    }),
                    new Promise<boolean>((_, reject) =>
                        setTimeout(() => reject(new Error('Auth timeout')), 10000)
                    ),
                ]);

                if (!authenticated) {
                    return;
                }

                // keycloak-js already exchanged the code (PKCE) during init -> send the token to backend, which sets httpOnly cookies
                if (keycloak.token) {
                    try {
                        await axiosInstance.post('/api/auth/token', {
                            accessToken: keycloak.token,
                            refreshToken: keycloak.refreshToken,
                            expiresIn: tokenLifetimeSeconds(keycloak.tokenParsed, 300),
                            refreshExpiresIn: tokenLifetimeSeconds(keycloak.refreshTokenParsed, 1800),
                        });
                    } catch {
                        // ignore
                    }
                }

                // Lazy sync - creates User in DB on first login
                try {
                    await initializeUser();
                } catch {
                    // user may already exist
                }

                try {
                    const user = await getMe();
                    setAvatarId(user.avatarId);
                } catch {
                    // ignore
                }

                // Check if Roommate exists
                try {
                    const res = await axiosInstance.get('/api/roommate/me');
                    setHasRoommate(true);
                    setRoommateId(res.data.id);
                } catch {
                    setHasRoommate(false);
                }

                // Fetch houseId
                try {
                    const res = await axiosInstance.get('/api/house/my');
                    setHouseId(res.data.id);
                } catch {
                    setHouseId(null);
                }

                setUserEmail(keycloak.tokenParsed?.email);

                const roles =
                    (keycloak.tokenParsed as {
                        realm_access?: { roles?: string[] };
                    })?.realm_access?.roles ?? [];

                setIsSuperAdmin(roles.includes('SUPER_ADMIN'));
                setIsAdmin(
                    roles.includes('SUPER_ADMIN') ||
                    roles.includes('LIGHT_ADMIN')
                );

                setIsAuthenticated(true);
            } catch (error) {
                console.error('Auth initialization failed:', error);
            } finally {
                setIsLoading(false);
            }
        };

        initAuth();
    }, []);
    const login = () => keycloak.login({
            redirectUri: window.location.origin + '/callback',
        });

    const logout = async () => {
        await axiosInstance.post('/api/auth/logout');
        keycloak.logout({ redirectUri: window.location.origin });
    };

    const refreshAuth = async () => {
        try {
            const res =await axiosInstance.get('/api/roommate/me');
            setHasRoommate(true);
            setRoommateId(res.data.id);
        } catch {
            setHasRoommate(false);
        }

        try {
            const res = await axiosInstance.get('/api/house/my');
            setHouseId(res.data.id);
        } catch {
            setHouseId(null);
        }
    };

    return (
        <AuthContext.Provider value={{
            isAuthenticated, isLoading, userEmail,
            hasRoommate, roommateId, houseId, avatarId,
            isAdmin, isSuperAdmin,
             login, logout, refreshAuth
        }}>
            {children}
        </AuthContext.Provider>
    );
};