import { describe, expect, it } from 'vitest';
import { swerefToWgs84, wgs84ToSweref } from './sweref.mjs';

const metresBetween = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) =>
  Math.hypot((a.lat - b.lat) * 111_320, (a.lon - b.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180));

describe('SWEREF 99 18 00', () => {
  it('puts the central meridian at easting 150 000', () => {
    expect(swerefToWgs84(6_580_000, 150_000).lon).toBe(18);
  });

  it('round-trips across Stockholm to well under a millimetre', () => {
    for (const p of [
      { lat: 59.3258, lon: 18.0704 },
      { lat: 59.2, lon: 17.7 },
      { lat: 59.45, lon: 18.35 },
    ]) {
      const { northing, easting } = wgs84ToSweref(p.lat, p.lon);
      expect(metresBetween(swerefToWgs84(northing, easting), p)).toBeLessThan(0.001);
    }
  });

  it("places Stockholmskällan's Slussen pin (post 3137) at Järnvågsplatsen", () => {
    // OSM: Södermalmstorg, the square on the old Järnvågsplatsen.
    const pin = swerefToWgs84(6_578_380.2, 154_102.3);
    expect(metresBetween(pin, { lat: 59.3196, lon: 18.0716 })).toBeLessThan(150);
  });
});
