import { describe, expect, it } from 'vitest';
import { recalledScroll, rememberScroll } from './scrollMemory';

describe('scrollMemory', () => {
  it('returns the saved position and 0 for a screen never left', () => {
    rememberScroll('arkivet/kartboken', 1234);
    expect(recalledScroll('arkivet/kartboken')).toBe(1234);
    expect(recalledScroll('arkivet/kartmakarna')).toBe(0);
  });
});
