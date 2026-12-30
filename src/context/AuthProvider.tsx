import { useCallback, useEffect, useState, type ReactNode } from 'react';
import axios from 'axios';
import { AuthContext } from './AuthContext.ts';
import keycloak, { initKeycloak } from '../services/keycloakService';
import axiosInstance from "@/services/axiosInstance.ts";
import {initializeUser} from "@/services/userService.ts";
import {getMe} from "@/api/userApi.ts";
import {getMyHouse} from "@/api/houseApi.ts";
import type { KeycloakTokenParsed } from 'keycloak-js';

// JWT exp/iat are absolute epoch seconds, but cookie max-age needs a duration.
// exp - iat: both set by Keycloak, so a wrong clock on the user's device doesn't matter.
// Falls back when a claim is missing or the result is not positive (e.g. offline tokens with exp 0).
const tokenLifetimeSeconds = (parsed: KeycloakTokenParsed | undefined, fallback: number): number => {
    if (!parsed?.exp || !parsed?.iat) return fallback;
    const lifetime = parsed.exp - parsed.iat;
    return lifetime > 0 ? lifetime : fallback;
};

// The backend answers 401 to every request of a closed account. axiosInstance refreshes the token on a 401
// and tries again, so a 401 that is still here after that is not an expired session.
// A failed refresh is excluded: that one is a session that really ended.
const isAccountDeactivated = (err: unknown): boolean =>
    axios.isAxiosError(err) && err.response?.status === 401 && !err.config?.url?.includes('/api/auth/');

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isDeactivated, setIsDeactivated] = useState(false);
    const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
    const [hasRoommate, setHasRoommate] = useState<boolean | null>(null);
    const [roommateId, setRoommateId] = useState<number | null>(null);
    const [houseId, setHouseId] = useState<number | null>(null);
    const [avatarId, setAvatarId] = useState<string | null>(null);

    const [isAdmin, setIsAdmin] = useState(false);
    const [isSuperAdmin, setIsSuperAdmin] = useState(false);

    // Loads roommate and house together. Used at startup and whenever a page needs fresh data.
    // useCallback: same function on every render, so pages can safely list it in their effect dependencies.
    // Never rejects: each part handles its own failure
    const refreshAuth = useCallback(async () => {
        const loadRoommate = async () => {
            try {
                const res = await axiosInstance.get('/api/roommate/me');
                setHasRoommate(true);
                setRoommateId(res.data.id);
            } catch (err) {
                // only 404 means "no profile yet" and leads to /complete-profile.
                // a temporary failure must not send an existing roommate there
                if (axios.isAxiosError(err) && err.response?.status === 404) {
                    setHasRoommate(false);
                } else {
                    console.error('Could not load roommate', err);
                }
            }
        };

        // getMyHouse returns null when the user has no house (204 or legacy 404)
        const loadHouse = async () => {
            try {
                const myHouse = await getMyHouse();
                setHouseId(myHouse?.id ?? null);
            } catch (err) {
                // temporary failure: keep the current house instead of showing "no house"
                console.error('Could not load house', err);
            }
        };

        await Promise.all([loadRoommate(), loadHouse()]);
    }, []);

    useEffect(() => {
        // StrictMode runs this effect twice in dev: the first run is cleaned up (cancelled = true) and stops
        // after the shared init, so the API calls below run once and a stale run can't end loading early
        let cancelled = false;

        const initAuth = async () => {
            try {
                const authenticated = await Promise.race([
                    initKeycloak(),
                    new Promise<boolean>((_, reject) =>
                        setTimeout(() => reject(new Error('Auth timeout')), 10000)
                    ),
                ]);

                if (cancelled || !authenticated) {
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

                // independent of each other, so they run together instead of one after the other
                const [deactivated] = await Promise.all([
                    getMe()
                        .then(user => { setAvatarId(user.avatarId); return false; })
                        .catch((err: unknown) => isAccountDeactivated(err)), // any other failure: keep the default avatar
                    refreshAuth(),
                ]);

                // isAuthenticated stays false: no page, notification or WebSocket may start for a closed account
                if (deactivated) {
                    setIsDeactivated(true);
                    return;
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
                if (!cancelled) setIsLoading(false);
            }
        };

        void initAuth();  // initAuth catches its own errors (try/catch/finally)
        return () => { cancelled = true; };
    }, [refreshAuth]);

    // Keycloak sends the user straight back to the page they wanted (keycloak-js strips the #code itself).
    // Only same-site relative paths: "/expenses" yes, "//evil.com" or "/\evil.com" no (browsers read those as another host).
    // Defense in depth: origin is prefixed anyway and Keycloak checks Valid redirect URIs.
    const login = (returnTo?: string) => {
        const safePath = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') && !returnTo.startsWith('/\\')
            ? returnTo
            : '/';
        keycloak.login({ redirectUri: window.location.origin + safePath })
            .catch(err => console.error('Keycloak login redirect failed', err)); // rare: only builds the URL and redirects
    };

    // Never rejects: the Keycloak logout must run even if the backend call fails (deploy, timeout, 500),
    // otherwise the user would think they logged out while the Keycloak session stays open
    const logout = async () => {
        try {
            await axiosInstance.post('/api/auth/logout'); // backend clears the httpOnly cookies
        } catch (err) {
            console.error('Backend logout failed, continuing with Keycloak logout', err);
        }
        keycloak.logout({ redirectUri: window.location.origin })
            .catch(err => console.error('Keycloak logout failed', err));
    };

    return (
        <AuthContext.Provider value={{
            isAuthenticated, isLoading, isDeactivated, userEmail,
            hasRoommate, roommateId, houseId, avatarId,
            isAdmin, isSuperAdmin,
             login, logout, refreshAuth, setAvatarId
        }}>
            {children}
        </AuthContext.Provider>
    );
};