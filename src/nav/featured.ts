import type { BranchId, ModeId } from '../types';

// Presentation choices of the premium mode screens (DESIGN-V2 §1.2). Kept in code, not in the profile, so the
// profiles (and enkel) stay untouched. Provisional until Lelle confirms (docs/BESLUT.md).

/** The branch shown as the large "Börja här" card on each mode screen. */
export const FEATURED: Record<ModeId, BranchId> = {
  har: 'kartan-under-fotterna',
  'da-och-nu': 'tona',
  arkivet: 'kartboken',
  'mitt-stockholm': 'sparat',
};

/** Branches that are not built yet: shown as a quiet row without a link. The feature stream removes an id when it ships. */
export const UNBUILT: BranchId[] = ['minnen'];

/** What a branch needs, shown as a small tag so nobody is surprised by a location prompt or device-only data. */
export const BRANCH_NEEDS: Partial<Record<BranchId, 'location' | 'device'>> = {
  'bilder-harifran': 'location',
  'kartan-under-fotterna': 'location',
  'pa-vag-forbi': 'location',
  'mina-gator': 'device',
  slakten: 'device',
  sparat: 'device',
};

export function featuredOf(mode: ModeId, branches: BranchId[]): BranchId | undefined {
  const preferred = FEATURED[mode];
  return branches.includes(preferred) ? preferred : branches[0];
}
