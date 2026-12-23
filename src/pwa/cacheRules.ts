// Service worker cache rules. Workbox serialises urlPattern with toString(),
// so these must be regex literals: functions lose their closure in sw.js.

// Hotlinked thumbnails from Stockholmskällan (302 → Azure blob). No CORS headers, so they are cached as opaque responses (status 0).
export const SOURCE_IMAGE_PATTERN =
  /^https:\/\/(stockholmskallan\.stockholm\.se|sklivedata\.blob\.core\.windows\.net)\//;

// Zoom images on GitHub Pages (see src/config.ts). CORS enabled, cached as real 200 responses.
export const ZOOM_IMAGE_PATTERN = /^https:\/\/lellehubo-ux\.github\.io\/tidslager-zoom\//;

// Catalogue files fetched at runtime (everything under /data/ that is not precached).
export const CATALOGUE_PATTERN = /\/data\/.+\.json$/;

// Only the index files are precached; per-item, per-decade and per-street files are cached on first use.
export const PRECACHED_CATALOGUE = [
  'data/kartor.json',
  'data/kartmakare.json',
  'data/omraden/*/index.json',
  'data/gator/index.json',
  // Dagens tidsresa is the start screen, so its ~30 small files must work offline (SPEC §6).
  'data/dagens/*.json',
  // Kartan under fötterna is used outdoors, often with poor coverage: the control points are a few kB.
  'data/georef/*.json',
];
