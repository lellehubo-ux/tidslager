// Street name from a position via Nominatim reverse geocoding (SPEC §3 Bilder härifrån).
// Usage policy: at most one call per 10 s per user, answers cached per 50 m, an identifying
// Referer (the browser sends the app's origin), attribution in the view, no autocomplete.
// Positions are kept only in this device's localStorage and are never logged or put in a URL.

export const NOMINATIM_REVERSE = 'https://nominatim.openstreetmap.org/reverse';
export const MIN_INTERVAL_MS = 10_000;
export const CACHE_RADIUS_M = 50;
const CACHE_MAX = 50;
const CACHE_KEY = 'tidslager-har-gator';
const LAST_CALL_KEY = 'tidslager-har-senast';

export interface Position {
  lat: number;
  lon: number;
}

export interface CachedStreet extends Position {
  road: string | null; // null: Nominatim found no street here
}

/** Distance in metres (haversine). */
export function distanceM(a: Position, b: Position): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h));
}

/** The cached answer within CACHE_RADIUS_M of the position, nearest first. */
export function cachedNear(cache: CachedStreet[], at: Position): CachedStreet | undefined {
  let best: CachedStreet | undefined;
  let bestDistance = Infinity;
  for (const entry of cache) {
    const d = distanceM(entry, at);
    if (d <= CACHE_RADIUS_M && d < bestDistance) {
      best = entry;
      bestDistance = d;
    }
  }
  return best;
}

/** Adds an answer, newest first, at most CACHE_MAX entries. Coordinates rounded to about 10 m. */
export function addToCache(cache: CachedStreet[], entry: CachedStreet): CachedStreet[] {
  const round = (n: number) => Math.round(n * 10_000) / 10_000;
  return [{ lat: round(entry.lat), lon: round(entry.lon), road: entry.road }, ...cache].slice(0, CACHE_MAX);
}

/** Milliseconds to wait before the next call is allowed. */
export function waitMs(lastCallAt: number | undefined, now: number): number {
  if (lastCallAt === undefined) return 0;
  return Math.max(0, lastCallAt + MIN_INTERVAL_MS - now);
}

export function reverseUrl(at: Position): string {
  const params = new URLSearchParams({
    format: 'jsonv2',
    lat: at.lat.toFixed(6),
    lon: at.lon.toFixed(6),
    zoom: '17', // street level
    addressdetails: '1',
    'accept-language': 'sv',
  });
  return `${NOMINATIM_REVERSE}?${params}`;
}

/** The street in a Nominatim answer: a road, or a pedestrian street or square when there is no road. */
export function roadOf(answer: unknown): string | null {
  const address = (answer as { address?: Record<string, unknown> } | null)?.address;
  if (!address) return null;
  for (const key of ['road', 'pedestrian', 'square', 'footway', 'cycleway', 'path']) {
    const value = address[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(window.localStorage.getItem(key) ?? 'null') as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage blocked: the throttle still holds within this visit through lastCall below.
  }
}

let lastCall: number | undefined;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The street at a position: from the cache when within 50 m, otherwise one throttled call to Nominatim.
 * Resolves to null when Nominatim knows no street there. Rejects on network or HTTP errors.
 */
export async function streetAt(at: Position, signal?: AbortSignal): Promise<string | null> {
  const cache = readJson<CachedStreet[]>(CACHE_KEY, []);
  const hit = cachedNear(cache, at);
  if (hit) return hit.road;

  const stored = readJson<number | null>(LAST_CALL_KEY, null) ?? undefined;
  const last = Math.max(lastCall ?? 0, stored ?? 0) || undefined;
  const wait = waitMs(last, Date.now());
  if (wait > 0) await sleep(wait);
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

  lastCall = Date.now();
  writeJson(LAST_CALL_KEY, lastCall);
  const response = await fetch(reverseUrl(at), { signal, referrerPolicy: 'strict-origin-when-cross-origin' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const road = roadOf(await response.json());
  writeJson(CACHE_KEY, addToCache(cache, { ...at, road }));
  return road;
}
