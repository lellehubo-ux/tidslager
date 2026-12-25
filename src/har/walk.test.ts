import { describe, expect, it } from 'vitest';
import { nearestStop, walkLengthKm } from './walk';

describe('walkLengthKm', () => {
  it('sums the straight lines between the stops in order, one decimal', () => {
    // 0.01° latitude is about 1.11 km; two legs give about 2.2 km.
    const km = walkLengthKm([
      { lat: 59.32, lon: 18.07 },
      { lat: 59.33, lon: 18.07 },
      { lat: 59.32, lon: 18.07 },
    ]);
    expect(km).toBe(2.2);
  });

  it('is null when a stop lies outside the fitted map', () => {
    expect(walkLengthKm([{ lat: 59.32, lon: 18.07 }, null])).toBeNull();
  });

  it('is null with fewer than two stops or a length that rounds to 0 km', () => {
    expect(walkLengthKm([{ lat: 59.32, lon: 18.07 }])).toBeNull();
    expect(walkLengthKm([{ lat: 59.32, lon: 18.07 }, { lat: 59.3201, lon: 18.07 }])).toBeNull();
  });
});

describe('nearestStop', () => {
  const stops = [
    { px: 100, py: 100 },
    { px: 300, py: 100 },
    { px: 310, py: 110 },
  ];

  it('picks the nearest stop within the radius', () => {
    expect(nearestStop(stops, 110, 95, 50)).toBe(0);
    expect(nearestStop(stops, 312, 112, 50)).toBe(2);
  });

  it('returns null when the tap is outside every radius', () => {
    expect(nearestStop(stops, 200, 300, 50)).toBeNull();
    expect(nearestStop([], 0, 0, 50)).toBeNull();
  });
});
