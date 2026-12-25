import type { BranchId, ModeId } from '../types';

// Presentation choices of the premium mode screens (DESIGN-V2 §1.2). Kept in code, not in the profile, so the
// profiles (and enkel) stay untouched. Provisional until Lelle confirms (docs/BESLUT.md).

/** The branches shown as large "Börja här" cards on each mode screen, in order. Då och nu leads with the timeline
 *  and Försvunnet Stockholm; Tona mellan åren stays in the list below (Lelle 2026-12-25). */
export const FEATURED: Record<ModeId, BranchId[]> = {
  har: ['kartan-under-fotterna'],
  'da-och-nu': ['tidslinje', 'forsvunnet'],
  arkivet: ['kartboken'],
  'mitt-stockholm': ['sparat'],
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

/** The featured branches the profile has; the first branch when it has none of them. */
export function featuredOf(mode: ModeId, branches: BranchId[]): BranchId[] {
  const preferred = FEATURED[mode].filter((branch) => branches.includes(branch));
  if (preferred.length > 0) return preferred;
  return branches.length > 0 ? [branches[0]!] : [];
}
