/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolveProfileId } from './src/profile/resolveProfileId.ts';
import { CATALOGUE_PATTERN, IMAGE_HOST_PATTERN, PRECACHED_CATALOGUE } from './src/pwa/cacheRules.ts';

// The Vite mode selects the profile: `--mode enkel` builds the gift version,
// everything else builds standard. No .env files are used; the app has no secrets.
export default defineConfig(({ mode }) => {
  const profileId = resolveProfileId(mode);
  const profilePath = fileURLToPath(new URL(`./profiles/${profileId}.json`, import.meta.url));
  const profile = JSON.parse(readFileSync(profilePath, 'utf8')) as { appName: string };

  return {
    resolve: {
      alias: { '@profile': profilePath },
    },
    build: {
      outDir: `dist/${profileId}`,
      emptyOutDir: true,
    },
    plugins: [
      react(),
      {
        name: 'profile-html-title',
        transformIndexHtml: (html: string) => html.replace('%APP_NAME%', profile.appName),
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg'],
        manifest: {
          name: profile.appName,
          short_name: profile.appName,
          lang: 'sv',
          start_url: '.',
          display: 'standalone',
          background_color: '#f6f1e7',
          theme_color: '#f6f1e7',
          icons: [
            { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          ],
        },
        workbox: {
          // App shell plus catalogue index files. Other catalogue files are cached on first use.
          globPatterns: ['*.{js,css,html,svg,png}', 'assets/**/*.{js,css,svg,png}', ...PRECACHED_CATALOGUE],
          runtimeCaching: [
            {
              urlPattern: IMAGE_HOST_PATTERN,
              handler: 'CacheFirst',
              options: {
                cacheName: 'bilder',
                expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 60 },
                // 0 (opaque) stays until step 2 confirms images load with crossOrigin="anonymous".
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: CATALOGUE_PATTERN,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'katalog',
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
      }),
    ],
    test: {
      include: ['src/**/*.test.ts', 'scripts/**/*.test.{ts,mjs}'],
    },
  };
});
