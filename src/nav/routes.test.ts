import { describe, expect, it } from 'vitest';
import standard from '../../profiles/standard.json';
import enkel from '../../profiles/enkel.json';
import type { Profile } from '../types';
import { backPath, modeOfBranch, parentPath, parsePath, pathFor, resolveScreen } from './routes';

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

describe('resolveScreen', () => {
  it('resolves the control point tool on the dev server, and only with a map id', () => {
    // Vitest runs with import.meta.env.DEV true; production builds never reach this branch.
    expect(resolveScreen(standard as Profile, ['georef', '9736'])).toEqual({ kind: 'georefTool', mapId: '9736' });
    expect(resolveScreen(standard as Profile, ['georef'])).toEqual({ kind: 'home' });
  });

  it('resolves the hidden import page before the mode lookup, in both profiles', () => {
    expect(resolveScreen(enkel as Profile, ['import'])).toEqual({ kind: 'import' });
    expect(resolveScreen(standard as Profile, ['import'])).toEqual({ kind: 'import' });
  });

  it('falls back home when the profile has no import', () => {
    const noImport = { ...enkel, features: { ...enkel.features, import: false } } as Profile;
    expect(resolveScreen(noImport, ['import'])).toEqual({ kind: 'home' });
  });

  it('resolves home, modes and branches with the rest of the route', () => {
    expect(resolveScreen(enkel as Profile, [])).toEqual({ kind: 'home' });
    expect(resolveScreen(enkel as Profile, ['har'])).toEqual({ kind: 'home' });
    expect(resolveScreen(enkel as Profile, ['mitt-stockholm'])).toEqual({ kind: 'mode', mode: 'mitt-stockholm' });
    expect(resolveScreen(enkel as Profile, ['mitt-stockholm', 'slakten', 'p1'])).toEqual({
      kind: 'branch',
      mode: 'mitt-stockholm',
      branch: 'slakten',
      rest: ['p1'],
    });
    // A branch under the wrong mode shows the mode.
    expect(resolveScreen(enkel as Profile, ['arkivet', 'slakten'])).toEqual({ kind: 'mode', mode: 'arkivet' });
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
