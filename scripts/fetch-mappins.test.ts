import { describe, expect, it } from 'vitest';
import { toPins } from './fetch-mappins.mjs';

describe('toPins', () => {
  it('drops the 1234/1234 placeholder and duplicates, and converts to WGS84', () => {
    const pins = toPins([
      { X: 6578380.2, Y: 154102.3 },
      { X: 6578380.2, Y: 154102.3 },
      { X: 1234.0, Y: 1234.0 },
    ]);
    expect(pins).toHaveLength(1);
    expect(pins[0]?.lat).toBeCloseTo(59.3206, 3);
    expect(pins[0]?.lon).toBeCloseTo(18.072, 3);
  });

  it('accepts a missing coordinate list', () => {
    expect(toPins(undefined)).toEqual([]);
  });
});
