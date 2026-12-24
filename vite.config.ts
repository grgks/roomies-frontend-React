import path from "path"
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import {type ManifestOptions, VitePWA} from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// Single source of truth for the app version. Bumped with `npm version <x> --no-git-tag-version`
const { version } = JSON.parse(
    readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf-8')
) as { version: string }

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        VitePWA({
            strategies: 'injectManifest',
            srcDir: 'src',
            filename: 'sw.ts',
            registerType: 'autoUpdate',
            injectRegister: 'script',
            manifest: {
                name: 'The Roommies',
                short_name: 'Roommies',
                description: 'Διαχείριση συγκατοίκησης: έξοδα, εργασίες, μηνύματα & προσκλήσεις σπιτιού. Όλα σε ένα μέρος.',
                start_url: '/',
                scope: '/',
                display: 'standalone',
                background_color: '#563773',
                theme_color: '#563773',
                lang: 'el',
                dir: 'ltr',
                gcm_sender_id: '103953800507',
                categories: ['lifestyle', 'productivity', 'social'],
                icons: [
                    { src: '/roomies-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                    { src: '/roomies-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
                    { src: '/roomies-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
                    { src: '/roomies-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
                    { src: '/roomies-badge-96.png', sizes: '96x96', type: 'image/png', purpose: 'monochrome' },
                ],
            } as Partial<ManifestOptions> & { gcm_sender_id: string }, // gcm_sender_id is missing from the plugin types
            injectManifest: {
                // webp: the logo is shown by OfflineOverlay, so it must be available without network
                globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
                // silent check-sso must always come from the network: the precache keeps a copy together with
                // the headers it had when cached, and an old copy (frame-ancestors 'none') is what blocked the iframe
                globIgnores: ['**/silent-check-sso.html', '**/silent-check-sso.js'],
            },
            devOptions: {
                enabled: false,
            },
        }),
    ],
    resolve: {
        alias: {
            "@": path.resolve(import.meta.dirname, "./src"),
        },
    },
    define: {
        global: 'globalThis',
        __APP_VERSION__: JSON.stringify(version),   // define is plain text replacement. Without stringify it would inject 1.0.0 as code, not a string
    },
})