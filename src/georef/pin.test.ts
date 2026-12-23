import { describe, expect, it } from 'vitest';
import { placePin } from './pin';
import { fitTransform } from './transform';

// A synthetic north-up map: 1 px = 1 m east and south of an origin near Slussen.
const ORIGIN = { lat: 59.32, lon: 18.07 };
const M_PER_DEG_LAT = 111_320;
const M_PER_DEG_LON = 111_320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
const at = (px: number, py: number) => ({
  px,
  py,
  lat: ORIGIN.lat - py / M_PER_DEG_LAT,
  lon: ORIGIN.lon + px / M_PER_DEG_LON,
});
const SIZE = { width: 1000, height: 800 };
const t = fitTransform([at(100, 100), at(900, 120), at(500, 700), at(150, 650)], { method: 'affine' });

describe('placePin', () => {
  it('puts a position inside the map on the right pixel', () => {
    const p = at(400, 300);
    const pin = placePin(t, SIZE, p, 10);
    expect(pin.inside).toBe(true);
    expect(pin.px).toBeCloseTo(400, 0);
    expect(pin.py).toBeCloseTo(300, 0);
  });

  it('combines map error and position accuracy and rounds up to 5 m', () => {
    const pin = placePin(t, SIZE, at(400, 300), 12);
    expect(pin.metres).toBe(15);
    expect(pin.radiusPx).toBeCloseTo(15, 0);
  });

  it('never shows less than 5 m', () => {
    expect(placePin(t, SIZE, at(400, 300), 0).metres).toBe(5);
  });

  it('marks a position off the image as outside', () => {
    expect(placePin(t, SIZE, at(1500, 300), 10).inside).toBe(false);
  });

  it('treats an unknown accuracy as zero', () => {
    expect(placePin(t, SIZE, at(400, 300), Number.NaN).metres).toBe(5);
  });
});
