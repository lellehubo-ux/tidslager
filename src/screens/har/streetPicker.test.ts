import { describe, expect, it } from 'vitest';
import { filterStreets } from './StreetPicker';

const streets = [
  { slug: 'ostgotagatan', name: 'Östgötagatan', count: 3 },
  { slug: 'atlasgatan', name: 'Atlasgatan', count: 1 },
  { slug: 'hornsgatan', name: 'Hornsgatan', count: 9 },
];

describe('filterStreets', () => {
  it('sorts in Swedish order, with Ö last', () => {
    expect(filterStreets(streets, '').map((s) => s.slug)).toEqual(['atlasgatan', 'hornsgatan', 'ostgotagatan']);
  });

  it('matches part of the name, ignoring case', () => {
    expect(filterStreets(streets, ' HORNS').map((s) => s.slug)).toEqual(['hornsgatan']);
    expect(filterStreets(streets, 'östgöta').map((s) => s.slug)).toEqual(['ostgotagatan']);
    expect(filterStreets(streets, 'xyz')).toEqual([]);
  });
});
