import { describe, expect, it } from 'vitest';
import { forgetUnlessAncestor, hasMemory, recalled, remember } from './screenMemory';

describe('screenMemory', () => {
  it('returns saved values and defaults for a screen never left', () => {
    remember('arkivet/kartboken', { scrollY: 1234, area: 'city' });
    expect(recalled('arkivet/kartboken')).toEqual({ scrollY: 1234, area: 'city' });
    expect(recalled('arkivet/kartmakarna')).toEqual({ scrollY: 0, area: null });
  });

  it('keeps the list while the user is on a map below it, and wipes it on any other screen', () => {
    remember('arkivet/kartboken', { scrollY: 500 });
    remember('arkivet/kartmakarna', { scrollY: 80 });
    remember('arkivet/kartmakarna/august-emanuel-pahlman', { scrollY: 300 });

    forgetUnlessAncestor('arkivet/kartboken/92');
    expect(hasMemory('arkivet/kartboken')).toBe(true);
    expect(hasMemory('arkivet/kartmakarna')).toBe(false);

    remember('arkivet/kartmakarna', { scrollY: 80 });
    remember('arkivet/kartmakarna/august-emanuel-pahlman', { scrollY: 300 });
    forgetUnlessAncestor('arkivet/kartmakarna/august-emanuel-pahlman/92');
    expect(hasMemory('arkivet/kartmakarna')).toBe(true);
    expect(hasMemory('arkivet/kartmakarna/august-emanuel-pahlman')).toBe(true);
    expect(hasMemory('arkivet/kartboken')).toBe(false);

    forgetUnlessAncestor('');
    expect(hasMemory('arkivet/kartmakarna')).toBe(false);
  });

  it('does not treat a screen with a similar name as a parent', () => {
    remember('arkivet/kartmakarna', { scrollY: 10 });
    forgetUnlessAncestor('arkivet/kartmakarna-extra/1');
    expect(hasMemory('arkivet/kartmakarna')).toBe(false);
  });
});
