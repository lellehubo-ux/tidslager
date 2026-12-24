import { describe, expect, it } from 'vitest';
import enkelJson from '../../profiles/enkel.json';
import standardJson from '../../profiles/standard.json';
import type { Profile } from '../types';
import { resolveColors } from './applyTheme';
import tokens from './tokens.json';

const enkel = enkelJson as Profile;
const standard = standardJson as Profile;

describe('look (UX review 2026-12-24)', () => {
  it('keeps enkel on the plain tokens it had in enkel-v1.0', () => {
    expect(enkel.look).toBeUndefined();
    expect(resolveColors(enkel, false)).toBe(tokens.light);
    expect(resolveColors(enkel, true)).toBe(tokens.light);
  });

  it('gives standard the premium tokens, light and dark', () => {
    expect(standard.look).toBe('premium');
    expect(resolveColors(standard, false)).toBe(tokens.premium.light);
    expect(resolveColors(standard, true)).toBe(tokens.premium.dark);
  });
});
