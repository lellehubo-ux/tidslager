import { describe, expect, it } from 'vitest';
import standardJson from '../../profiles/standard.json';
import type { Profile } from '../types';
import { savedPath } from './savedPath';

const standard = standardJson as Profile;

describe('savedPath (BESLUT 2026-12-25)', () => {
  it('opens a map on its own page in Kartboken, wherever it was saved', () => {
    expect(savedPath(standard, { id: 9736, type: 'Karta' }, ['da-och-nu', 'tona', '9736-31552'])).toBe('/arkivet/kartboken/9736');
  });

  it('keeps the route a photo was saved from', () => {
    expect(savedPath(standard, { id: 23093, type: 'Foto' }, ['da-och-nu', 'forsvunnet', 'norrmalmsregleringen'])).toBe(
      '/da-och-nu/forsvunnet/norrmalmsregleringen',
    );
  });

  it('keeps the route when the profile has no Kartboken', () => {
    const noKartboken = { ...standard, modes: { ...standard.modes, arkivet: [] } } as Profile;
    expect(savedPath(noKartboken, { id: 9736, type: 'Karta' }, ['da-och-nu', 'tona'])).toBe('/da-och-nu/tona');
  });
});
