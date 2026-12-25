/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { resolveProfileId } from './src/profile/resolveProfileId.ts';
import { CATALOGUE_PATTERN, PRECACHED_CATALOGUE, SOURCE_IMAGE_PATTERN, ZOOM_IMAGE_PATTERN } from './src/pwa/cacheRules.ts';

// The Vite mode selects the profile: `--mode enkel` builds the gift version,
// everything else builds standard. No .env files are used; the app has no secrets.
export default defineConfig(({ mode }) => {
  const profileId = resolveProfileId(mode);
  const profilePath = fileURLToPath(new URL(`./profiles/${profileId}.json`, import.meta.url));
  const profile = JSON.parse(readFileSync(profilePath, 'utf8')) as { appName: string; description: string; icon: string; look?: 'plain' | 'premium' };
  // Manifest colours come from the profile's look in the theme tokens, so the paper colour lives in one place.
  // Android builds the splash screen from background_color, the icon and the name.
  const tokens = JSON.parse(readFileSync(new URL('./src/theme/tokens.json', import.meta.url), 'utf8')) as {
    looks: Record<'plain' | 'premium', { light: { paper: string } }>;
  };
  const paper = tokens.looks[profile.look ?? 'plain'].light.paper;
  const premium = profile.look === 'premium';
  // Plain keeps the exact viewport and head of enkel-v1.0; premium draws under the status bar (DESIGN-V2 §6.3).
  const viewport = premium ? 'width=device-width, initial-scale=1, viewport-fit=cover' : 'width=device-width, initial-scale=1.0';
  const appleMeta = [
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
    '<meta name="mobile-web-app-capable" content="yes" />',
    '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />',
    `<meta name="apple-mobile-web-app-title" content="${profile.appName}" />`,
  ];
  const withAppleMeta = (html: string) =>
    premium
      ? html.replace('%APPLE_META%', appleMeta.join('\n    '))
      : html.replace(/^[ \t]*%APPLE_META%\r?\n/m, ''); // the whole line goes, so plain output stays byte-identical
  // Home screen shortcuts (premium only). The names mirror sv.json: "Var är jag?", branch.kartboken, branch.tona.
  const shortcuts = [
    { name: 'Var är jag?', url: './#/har/kartan-under-fotterna' },
    { name: 'Kartboken', url: './#/arkivet/kartboken' },
    { name: 'Tona mellan åren', url: './#/da-och-nu/tona' },
  ].map((s) => ({ ...s, icons: [{ src: `${profile.icon}-192.png`, sizes: '192x192', type: 'image/png' }] }));
  const premiumManifest = premium
    ? { display_override: ['standalone' as const], categories: ['travel', 'education'], shortcuts }
    : {};

  return {
    // Relative base: the app is served from a repo sub-path on GitHub Pages and uses hash routes.
    base: './',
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
        transformIndexHtml: (html: string) =>
          withAppleMeta(html).replace('%VIEWPORT%', viewport).replace('%APP_NAME%', profile.appName).replace('%APP_DESCRIPTION%', profile.description).replaceAll('%APP_ICON%', profile.icon).replace('%THEME_COLOR%', paper),
      },
      VitePWA({
        registerType: 'autoUpdate',
        // The glob below already precaches the root icons; adding the manifest icons again listed them twice.
        includeManifestIcons: false,
        manifest: {
          id: profileId,
          name: profile.appName,
          description: profile.description,
          short_name: profile.appName,
          lang: 'sv',
          start_url: '.',
          display: 'standalone',
          background_color: paper,
          theme_color: paper,
          icons: [
            { src: `${profile.icon}.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
            { src: `${profile.icon}-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: `${profile.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
            // Both icons are full-bleed with the motif inside the safe zone, so the 512 file also serves as maskable.
            { src: `${profile.icon}-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          ...premiumManifest,
        },
        workbox: {
          // App shell plus catalogue index files. Other catalogue files are cached on first use.
          globPatterns: ['*.{js,css,html,svg,png}', 'assets/**/*.{js,css,svg,png,woff2}', ...PRECACHED_CATALOGUE],
          runtimeCaching: [
            {
              urlPattern: SOURCE_IMAGE_PATTERN,
              handler: 'CacheFirst',
              options: {
                cacheName: 'bilder',
                // Opaque (0): the source sends no CORS headers. Kept small (GRIND 3): Chrome books each opaque entry as several MB against the storage quota.
                expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: ZOOM_IMAGE_PATTERN,
              handler: 'CacheFirst',
              options: {
                cacheName: 'zoom',
                expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 60 },
                cacheableResponse: { statuses: [200] },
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
