import Keycloak from 'keycloak-js';

// Created one unique instance of keycloak for all application
// Singleton pattern. We do not want multiple instances
const keycloak = new Keycloak({
    url: import.meta.env.VITE_KEYCLOAK_URL,
    realm: import.meta.env.VITE_KEYCLOAK_REALM,
    clientId: import.meta.env.VITE_KEYCLOAK_CLIENT_ID,
});

// keycloak-js throws if init() runs twice on the same instance.
// React StrictMode runs effects twice in dev, so every caller shares this one promise
// instead of starting a second init (which used to fail and end loading too early).
let initPromise: Promise<boolean> | null = null;

export const initKeycloak = (): Promise<boolean> => {
    initPromise ??= keycloak.init({
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
        pkceMethod: 'S256',
        // Skips the session-status iframe (login-status-iframe.html) and its polling every 5 s.
        // The 3rd-party-cookie check (step1/step2.html) still runs: silent check-sso needs it.
        // The LCP gain comes from AppRouter not waiting for init, not from this option.
        // Trade-off: no live detection of a logout in another tab; the next API call then fails the
        // refresh and the axios interceptor logs the user out, so sessions still end correctly.
        checkLoginIframe: false,
    });
    return initPromise;
};

// The backend accepts an account deletion up to 5 minutes after the login (UserServiceImpl).
// One minute less here, so there is time to read the final step before pressing the button.
const RECENT_LOGIN_SECONDS = 4 * 60;

// auth_time: when the user typed the password. It does not change on a token refresh.
// UI only: it decides which button to show, the backend checks it again.
export const hasRecentLogin = (): boolean => {
    const authTime = keycloak.tokenParsed?.auth_time;
    if (!authTime) return false;
    // timeSkew = device clock - Keycloak clock, so a wrong clock on the device does not matter
    const serverNow = Date.now() / 1000 - (keycloak.timeSkew ?? 0);
    return serverNow - authTime < RECENT_LOGIN_SECONDS;
};

// prompt 'login': Keycloak asks for the password even though the session is still open
export const loginAgain = (returnTo: string): void => {
    keycloak.login({ prompt: 'login', redirectUri: window.location.origin + returnTo })
        .catch(err => console.error('Keycloak login redirect failed', err)); // rare: only builds the URL and redirects
};

export default keycloak;