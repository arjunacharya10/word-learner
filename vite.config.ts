import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    VitePWA({
      registerType: 'prompt',
      devOptions: { enabled: true },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg}', 'dictionary/*.json', 'icons/*.png'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        // The SPA navigation fallback (serving cached index.html for any unmatched
        // top-level navigation) is registered ahead of runtimeCaching routes and
        // claims ALL navigation requests by default — including clicking the GitHub
        // login link and GitHub's redirect back to /auth/callback, silently serving
        // the cached app shell instead of ever reaching those server routes. Exclude
        // them so real navigations to auth/api/dict always hit the network.
        navigateFallbackDenylist: [/^\/auth\//, /^\/api\//, /^\/dict\//],
        runtimeCaching: [
          {
            // /dict/* (dictionary lookups) and /api/* (session-bearing) both need fresh
            // network responses every time — the app persists normalized dictionary
            // results into IndexedDB itself, so a second HTTP-level cache would just be
            // a source of staleness, and caching authenticated responses is unsafe.
            urlPattern: /^\/(api|auth|dict)\//,
            handler: 'NetworkOnly',
          },
        ],
      },
      manifest: {
        name: 'word-learner',
        short_name: 'word-learner',
        description: 'Offline-first vocabulary lookup, quiz, and activity heatmap.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#0c0f0a',
        theme_color: '#0c0f0a',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
