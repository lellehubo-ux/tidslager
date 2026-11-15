/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolveProfileId } from './src/profile/resolveProfileId.ts';

// The Vite mode selects the profile: `--mode enkel` builds the gift version,
// everything else builds standard. No .env files are used; the app has no secrets.
export default defineConfig(({ mode }) => {
  const profileId = resolveProfileId(mode);
  const profilePath = fileURLToPath(new URL(`./profiles/${profileId}.json`, import.meta.url));
  const profile = JSON.parse(readFileSync(profilePath, 'utf8')) as { appName: string };

  // Images are hotlinked from Stockholmskällan (302 → Azure blob). Zoom image host is added after GRIND 2.
  const imageHosts = ['stockholmskallan.stockholm.se', 'sklivedata.blob.core.windows.net'];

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
          icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,json}'],
          runtimeCaching: [
            {
              urlPattern: ({ url }) => imageHosts.includes(url.hostname),
              handler: 'CacheFirst',
              options: {
                cacheName: 'bilder',
                expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [0, 200] },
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
