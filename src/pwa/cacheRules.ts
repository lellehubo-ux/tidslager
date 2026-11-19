// Service worker cache rules. Workbox serialises urlPattern with toString(),
// so these must be regex literals: functions lose their closure in sw.js.

// Hotlinked images from Stockholmskällan (302 → Azure blob). Zoom image host is added after GRIND 2.
export const IMAGE_HOST_PATTERN =
  /^https:\/\/(stockholmskallan\.stockholm\.se|sklivedata\.blob\.core\.windows\.net)\//;

// Catalogue files fetched at runtime (everything under /data/ that is not precached).
export const CATALOGUE_PATTERN = /\/data\/.+\.json$/;

// Only the index files are precached; per-item, per-decade and per-street files are cached on first use.
export const PRECACHED_CATALOGUE = [
  'data/kartor.json',
  'data/kartmakare.json',
  'data/omraden/*/index.json',
  'data/gator/index.json',
];
