import { describe, expect, it } from 'vitest';
import standard from '../../profiles/standard.json';
import enkel from '../../profiles/enkel.json';
import type { Profile } from '../types';
import { modeOfBranch, parentPath, parsePath, pathFor } from './routes';

describe('routes', () => {
  it('parses hash paths', () => {
    expect(parsePath('')).toEqual([]);
    expect(parsePath('#/')).toEqual([]);
    expect(parsePath('#/arkivet/kartboken')).toEqual(['arkivet', 'kartboken']);
  });

  it('finds the parent path', () => {
    expect(parentPath(['arkivet', 'kartboken'])).toBe('/arkivet');
    expect(parentPath(['arkivet'])).toBe('/');
  });

  it('resolves modes and branches against the profile', () => {
    expect(pathFor(standard as Profile, 'arkivet')).toBe('/arkivet');
    expect(pathFor(standard as Profile, 'kartboken')).toBe('/arkivet/kartboken');
    expect(modeOfBranch(enkel as Profile, 'tidslinje')).toBe('da-och-nu');
  });

  it('returns undefined for things the profile does not have', () => {
    expect(pathFor(enkel as Profile, 'har')).toBeUndefined();
    expect(pathFor(enkel as Profile, 'tona')).toBeUndefined();
  });
});
