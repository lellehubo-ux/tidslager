import { describe, expect, it } from 'vitest';
import type { ListItem } from '../types';
import { distanceM, nearbyMaps, staysInBranch } from './nearby';

const map = (id: number, pins?: { lat: number; lon: number }[]) => ({ id, pins }) as unknown as ListItem;
const SLUSSEN = { lat: 59.3196, lon: 18.0716 };

describe('distanceM', () => {
  it('measures about 111 m per 0.001 degree of latitude', () => {
    expect(distanceM(SLUSSEN, { lat: SLUSSEN.lat + 0.001, lon: SLUSSEN.lon })).toBeCloseTo(111.2, 0);
  });
});

describe('nearbyMaps', () => {
  const items = [
    map(1, [{ lat: 59.3206, lon: 18.072 }]), // ~110 m north
    map(2, [{ lat: 59.33, lon: 18.07 }, { lat: 59.3197, lon: 18.0717 }]), // second pin ~10 m away
    map(3, [{ lat: 59.34, lon: 18.05 }]), // ~2.5 km away
    map(4),
  ];

  it('keeps maps within the radius, nearest pin first', () => {
    expect(nearbyMaps(items, SLUSSEN, 300).map((n) => [n.item.id, n.metres])).toEqual([
      [2, 10],
      [1, 110],
    ]);
  });

  it('respects the limit', () => {
    expect(nearbyMaps(items, SLUSSEN, 5000, 1)).toHaveLength(1);
  });

  it('ignores maps without pins', () => {
    expect(nearbyMaps([map(4)], SLUSSEN, 1e9)).toEqual([]);
  });
});

describe('staysInBranch', () => {
  const FORBI = '/har/pa-vag-forbi';
  it('keeps the position on the list and on a map opened from it', () => {
    expect(staysInBranch('#/har/pa-vag-forbi', FORBI)).toBe(true);
    expect(staysInBranch('#/har/pa-vag-forbi/8955', FORBI)).toBe(true);
  });

  it('forgets it on another tab, the start screen or a look-alike path', () => {
    expect(staysInBranch('#/arkivet', FORBI)).toBe(false);
    expect(staysInBranch('#/', FORBI)).toBe(false);
    expect(staysInBranch('', FORBI)).toBe(false);
    expect(staysInBranch('#/har/pa-vag-forbiX', FORBI)).toBe(false);
  });
});
