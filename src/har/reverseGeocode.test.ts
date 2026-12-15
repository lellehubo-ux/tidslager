import { describe, expect, it } from 'vitest';
import { addToCache, cachedNear, distanceM, MIN_INTERVAL_MS, reverseUrl, roadOf, waitMs } from './reverseGeocode';

// Two points about 40 m apart on the same street, and one about 300 m away (made-up test positions).
const a = { lat: 59.3400, lon: 18.0700 };
const near = { lat: 59.3403, lon: 18.0703 };
const far = { lat: 59.3427, lon: 18.0700 };

describe('reverseGeocode', () => {
  it('measures distances in metres', () => {
    expect(distanceM(a, near)).toBeGreaterThan(30);
    expect(distanceM(a, near)).toBeLessThan(50);
    expect(distanceM(a, far)).toBeGreaterThan(250);
  });

  it('reuses an answer within 50 m and not beyond', () => {
    const cache = addToCache([], { ...a, road: 'Testgatan' });
    expect(cachedNear(cache, near)?.road).toBe('Testgatan');
    expect(cachedNear(cache, far)).toBeUndefined();
  });

  it('keeps "no street here" as an answer, so it is not asked again', () => {
    const cache = addToCache([], { ...a, road: null });
    expect(cachedNear(cache, near)).toEqual(expect.objectContaining({ road: null }));
  });

  it('keeps at most 50 entries, newest first', () => {
    let cache = addToCache([], { ...a, road: 'Först' });
    for (let i = 0; i < 60; i++) cache = addToCache(cache, { lat: 59 + i / 100, lon: 18, road: `G${i}` });
    expect(cache).toHaveLength(50);
    expect(cache[0]?.road).toBe('G59');
  });

  it('allows one call per 10 s', () => {
    expect(waitMs(undefined, 1000)).toBe(0);
    expect(waitMs(1000, 1000 + 4000)).toBe(MIN_INTERVAL_MS - 4000);
    expect(waitMs(1000, 1000 + MIN_INTERVAL_MS)).toBe(0);
  });

  it('asks Nominatim for a street-level answer in Swedish', () => {
    const url = new URL(reverseUrl(a));
    expect(url.origin + url.pathname).toBe('https://nominatim.openstreetmap.org/reverse');
    expect(url.searchParams.get('zoom')).toBe('17');
    expect(url.searchParams.get('accept-language')).toBe('sv');
    expect(url.searchParams.get('format')).toBe('jsonv2');
  });

  it('reads the street from the address, with fallbacks', () => {
    expect(roadOf({ address: { road: 'Testgatan', suburb: 'X' } })).toBe('Testgatan');
    expect(roadOf({ address: { pedestrian: 'Testtorget' } })).toBe('Testtorget');
    expect(roadOf({ address: { suburb: 'X' } })).toBeNull();
    expect(roadOf({ error: 'Unable to geocode' })).toBeNull();
    expect(roadOf(null)).toBeNull();
  });
});
