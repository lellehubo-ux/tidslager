import { describe, expect, it } from 'vitest';
import { altText } from './altText';

describe('altText', () => {
  it('uses the source alt text when it describes the image', () => {
    expect(altText({ alt: 'Kolorerad karta över Stockholm', title: 'Plan af Stockholm.' })).toBe('Kolorerad karta över Stockholm');
  });

  it('falls back to the title when alt is empty', () => {
    expect(altText({ alt: '  ', title: 'Plan af Stockholm.' })).toBe('Plan af Stockholm.');
  });

  it('falls back to the title for generic link text', () => {
    expect(altText({ alt: 'Öppna kartan i jpg-format.', title: 'Plan af Stockholm.' })).toBe('Plan af Stockholm.');
  });
});
