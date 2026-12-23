import { describe, expect, it } from 'vitest';
import { pinStyle } from './PinnedMap';

describe('pinStyle', () => {
  it('places the centre in percent of the image box', () => {
    expect(pinStyle(1310, 750, 2620, 3000)).toEqual({ left: '50%', top: '25%' });
  });

  it('keeps the ring round on a non-square image', () => {
    // 100 px radius on a 2620 x 3000 image: the width and height percentages differ by the image's aspect ratio.
    const style = pinStyle(1310, 1500, 2620, 3000, 100);
    const w = parseFloat(String(style.width));
    const h = parseFloat(String(style.height));
    expect(w * 2620).toBeCloseTo(h * 3000, 6);
    expect(w).toBeCloseTo((200 / 2620) * 100, 6);
  });
});
