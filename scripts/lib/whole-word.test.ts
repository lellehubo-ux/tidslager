import { describe, expect, it } from 'vitest';
import { wholeWord, wholeWordPattern } from './whole-word.mjs';

describe('wholeWord', () => {
  it('shows why \b must not be used: it fails on "på Östermalm"', () => {
    expect(/\bÖstermalm\b/.test('på Östermalm')).toBe(false);
    expect(/\bÖstermalm\b/i.test('Östermalm')).toBe(false);
  });
  it('matches whole words with Unicode boundaries', () => {
    expect(wholeWord('Östermalm').test('på Östermalm')).toBe(true);
    expect(wholeWord('Östermalm').test('Östermalm.')).toBe(true);
  });
  it('does not match inside longer words', () => {
    expect(wholeWord('Bältgatan').test('Storabältgatan 3')).toBe(false);
    expect(wholeWord('Bältgatan').test('Bältgatan 6')).toBe(true);
  });
  it('supports pattern sources with alternation', () => {
    const re = wholeWordPattern('katarina (församling|kyrka)');
    expect(re.test('Katarina kyrka brann')).toBe(true);
    expect(re.test('Katarina kyrkan')).toBe(false);
  });
});
