// Service worker cache rules. Workbox serialises urlPattern with toString(),
// so these must be regex literals: functions lose their closure in sw.js.

// Hotlinked thumbnails from Stockholmskällan (302 → Azure blob). No CORS headers, so they are cached as opaque responses (status 0).
// Bildarkivet's gallery cards carry ?galleri=1 (src/bildarkiv/pictures.ts) and are left to the browser's own cache:
// scrolling thousands of cards would otherwise push the walk, saved and opened pictures out of the 50-entry cache.
export const SOURCE_IMAGE_PATTERN =
  /^https:\/\/(stockholmskallan\.stockholm\.se|sklivedata\.blob\.core\.windows\.net)\/(?!.*[?&]galleri=1(&|$))/;

// Zoom images on GitHub Pages (see src/config.ts). CORS enabled, cached as real 200 responses.
export const ZOOM_IMAGE_PATTERN = /^https:\/\/lellehubo-ux\.github\.io\/tidslager-zoom\//;

// Catalogue files fetched at runtime (everything under /data/ that is not precached), the texter/ buckets included.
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
