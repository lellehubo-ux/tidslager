// Pure route helpers. Routes are hash paths: "/", "/arkivet", "/arkivet/kartboken".
import type { BranchId, ModeId, Profile } from '../types';

export type NavId = ModeId | BranchId;

export function parsePath(hash: string): string[] {
  const path = hash.replace(/^#/, '');
  return path.split('/').filter(Boolean).map(decodeURIComponent);
}

export function parentPath(segments: string[]): string {
  return `/${segments.slice(0, -1).join('/')}`;
}

export function modeOfBranch(profile: Profile, branch: string): ModeId | undefined {
  for (const [mode, branches] of Object.entries(profile.modes)) {
    if ((branches as string[]).includes(branch)) return mode as ModeId;
  }
  return undefined;
}

// Path for a mode or a branch, or undefined when the profile does not have it.
export function pathFor(profile: Profile, id: string): string | undefined {
  if (id in profile.modes) return `/${id}`;
  const mode = modeOfBranch(profile, id);
  return mode ? `/${mode}/${id}` : undefined;
}

// Where Back leads. A branch that has its own home button goes straight to the start screen,
// so the user never lands on a middle screen they have not seen. Reads the profile; no profile id checks.
export function backPath(profile: Profile, segments: string[]): string {
  const current = segments[segments.length - 1];
  if (current && (profile.homeButtons as string[]).includes(current)) return '/';
  return parentPath(segments);
}
