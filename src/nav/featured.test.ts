import { describe, expect, it } from 'vitest';
import standardJson from '../../profiles/standard.json';
import type { BranchId, ModeId, Profile } from '../types';
import { BRANCH_NEEDS, FEATURED, UNBUILT, featuredOf } from './featured';

const standard = standardJson as Profile;
const branchesOf = (mode: ModeId): BranchId[] => standard.modes[mode] ?? [];

describe('featured branches', () => {
  it('features a branch of its own mode in the standard profile', () => {
    for (const [mode, branches] of Object.entries(FEATURED) as [ModeId, BranchId[]][]) {
      for (const branch of branches) expect(branchesOf(mode)).toContain(branch);
    }
  });

  it('tags only branches the profile has', () => {
    const all = Object.values(standard.modes).flat();
    for (const branch of [...Object.keys(BRANCH_NEEDS), ...UNBUILT]) expect(all).toContain(branch);
  });

  it('falls back to the first branch when the featured one is missing', () => {
    expect(featuredOf('arkivet', ['kartmakarna', 'utskrift'])).toEqual(['kartmakarna']);
    expect(featuredOf('arkivet', branchesOf('arkivet'))).toEqual(['kartboken']);
    expect(featuredOf('arkivet', [])).toEqual([]);
  });

  it('leads Då och nu with the timeline and Försvunnet Stockholm, keeping Tona in the list', () => {
    expect(featuredOf('da-och-nu', branchesOf('da-och-nu'))).toEqual(['tidslinje', 'forsvunnet']);
    expect(featuredOf('da-och-nu', ['tona', 'forsvunnet'])).toEqual(['forsvunnet']);
  });
});
