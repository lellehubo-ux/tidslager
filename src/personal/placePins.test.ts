import { describe, expect, it } from 'vitest';
import maps from '../../public/data/kartor.json';
import { FAR_M, NEAR_M } from '../har/nearby';
import type { ListItem } from '../types';
import { PLACE_PIN_LIMIT, pinsNearPlace, placePosition } from './placePins';
import { parsePlaces } from './validate';

const map = (id: number, pins?: { lat: number; lon: number }[]) => ({ id, pins }) as unknown as ListItem;
const SLUSSEN = { lat: 59.3196, lon: 18.0716 };

describe('placePosition', () => {
  it('needs both coordinates', () => {
    expect(placePosition({ lat: 59.3, lon: 18.07 })).toEqual({ lat: 59.3, lon: 18.07 });
    expect(placePosition({ lat: 59.3 })).toBeUndefined();
    expect(placePosition({})).toBeUndefined();
    expect(placePosition({ lat: Number.NaN, lon: 18 })).toBeUndefined();
  });
});

describe('pinsNearPlace', () => {
  const items = [
    map(1, [{ lat: 59.3206, lon: 18.072 }]), // ~110 m
    map(2, [{ lat: 59.3197, lon: 18.0717 }]), // ~10 m
    map(3, [{ lat: 59.3266, lon: 18.0716 }]), // ~780 m
    map(4),
  ];

  it('says so when the place has no position, instead of guessing one', () => {
    expect(pinsNearPlace(items, {})).toEqual({ status: 'no-position' });
  });

  it('lists maps marked nearby, nearest first, without distances', () => {
    const result = pinsNearPlace(items, SLUSSEN);
    expect(result).toEqual({ status: 'found', radius: NEAR_M, wider: false, maps: [items[1], items[0]] });
  });

  it('widens to the far radius when nothing is near', () => {
    const result = pinsNearPlace([items[2]!], SLUSSEN);
    expect(result).toEqual({ status: 'found', radius: FAR_M, wider: true, maps: [items[2]] });
  });

  it('reports none when nothing is marked within the far radius', () => {
    expect(pinsNearPlace(items, { lat: 59.5, lon: 18.5 })).toEqual({ status: 'none', radius: FAR_M });
  });

  it('finds catalogue maps around Slussen, at most the limit', () => {
    const result = pinsNearPlace(maps as ListItem[], SLUSSEN);
    expect(result.status).toBe('found');
    if (result.status !== 'found') return;
    expect(result.maps.length).toBeGreaterThan(0);
    expect(result.maps.length).toBeLessThanOrEqual(PLACE_PIN_LIMIT);
    for (const found of result.maps) {
      expect(found.pins?.length).toBeGreaterThan(0);
      expect(found.sourceUrl).toMatch(/^https:\/\//);
      expect(found.licence).not.toBe('');
    }
  });
});

describe('place coordinates in the import', () => {
  const parse = (place: Record<string, unknown>) => parsePlaces({ places: [{ name: 'Götgatan', ...place }] }).file.places[0];

  it('keeps a position given as numbers or as text with a decimal comma', () => {
    expect(parse({ lat: 59.3176, lon: 18.0717 })).toMatchObject({ lat: 59.3176, lon: 18.0717 });
    expect(parse({ lat: '59,3176', lon: '18.0717' })).toMatchObject({ lat: 59.3176, lon: 18.0717 });
  });

  it('drops half, empty or impossible positions', () => {
    for (const given of [{ lat: 59.3 }, { lat: '', lon: '' }, { lat: 'nära', lon: 18 }, { lat: 120, lon: 18 }]) {
      const place = parse(given);
      expect(place?.lat).toBeUndefined();
      expect(place?.lon).toBeUndefined();
    }
  });
});
