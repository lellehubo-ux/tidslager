import { describe, expect, it } from 'vitest';
import standard from '../../profiles/standard.json';
import enkel from '../../profiles/enkel.json';
import type { Profile } from '../types';
import { backPath, modeOfBranch, parentPath, parsePath, pathFor } from './routes';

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

describe('backPath', () => {
  it('goes straight home from a branch that has a home button (enkel)', () => {
    expect(backPath(enkel as Profile, ['arkivet', 'kartboken'])).toBe('/');
    expect(backPath(enkel as Profile, ['da-och-nu', 'tidslinje'])).toBe('/');
  });

  it('goes to the mode from a branch without a home button', () => {
    expect(backPath(enkel as Profile, ['mitt-stockholm', 'mina-gator'])).toBe('/mitt-stockholm');
  });

  it('goes to the mode in the standard profile', () => {
    expect(backPath(standard as Profile, ['arkivet', 'kartboken'])).toBe('/arkivet');
  });

  it('goes home from a mode', () => {
    expect(backPath(standard as Profile, ['arkivet'])).toBe('/');
  });
});
