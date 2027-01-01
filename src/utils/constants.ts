// API
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

// Keycloak
export const KEYCLOAK_URL = import.meta.env.VITE_KEYCLOAK_URL as string;
export const KEYCLOAK_REALM = import.meta.env.VITE_KEYCLOAK_REALM as string;
export const KEYCLOAK_CLIENT_ID = import.meta.env.VITE_KEYCLOAK_CLIENT_ID as string;

// Roles
export const ROLE_SUPER_ADMIN = 'SUPER_ADMIN';
export const ROLE_LIGHT_ADMIN = 'LIGHT_ADMIN';
export const ROLE_ROOMMATE = 'ROOMMATE';

// Pagination
export const DEFAULT_PAGE_SIZE = 10;

export const NAV_LINKS = [
    { to: "/expenses",    label: "Expenses" },
    { to: "/roommates",   label: "Roommates" },
    { to: "/messages",    label: "Messages" },
    { to: "/tasks",       label: "Tasks" },
    { to: "/ratings",     label: "Ratings" },
    { to: "/invitations", label: "Invitations" },
    { to: "/house",       label: "Houses" },
] as const;

// Avatars
export const AVATARS = [
    { id: 'avatar_1',  url: '/avatars/avatar_1.svg' },
    { id: 'avatar_2',  url: '/avatars/avatar_2.svg' },
    { id: 'avatar_3',  url: '/avatars/avatar_3.svg' },
    { id: 'avatar_4',  url: '/avatars/avatar_4.svg' },
    { id: 'avatar_5',  url: '/avatars/avatar_5.svg' },
    { id: 'avatar_6',  url: '/avatars/avatar_6.svg' },
    { id: 'avatar_7',  url: '/avatars/avatar_7.svg' },
    { id: 'avatar_8',  url: '/avatars/avatar_8.svg' },
    { id: 'avatar_9',  url: '/avatars/avatar_9.svg' },
    { id: 'avatar_10', url: '/avatars/avatar_10.svg' },
] as const;

export const PRIVACY_POLICY_LAST_UPDATED = {
    el: "30 Δεκεμβρίου 2026",
    en: "December 30, 2026",
};

export const TERMS_LAST_UPDATED = {
    el: "18 Δεκεμβρίου 2026",
    en: "December 18, 2026",
};

export const APPLICATION_EMAIL = "theroomiesprod@outlook.com";
export const CREATOR_GITHUB_URL = "https://github.com/grgks";   // full URL. used as href

export const CREATOR_GITHUB_LABEL = "github.com/grgks";         // display text (Contact page)

export const CREATOR_LINKEDIN_URL = "https://www.linkedin.com/in/giorgos-k-dev/";   // full URL. used directly as href

// DeleteAccountModal opens from the URL, so it also opens after the redirect back from Keycloak
export const DELETE_ACCOUNT_PATH = '/dashboard?deleteAccount=start';
export const ACCOUNT_DELETED_PATH = '/login?deleteAccount=done';
