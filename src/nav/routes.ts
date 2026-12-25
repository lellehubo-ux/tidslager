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

// The hidden import page (SPEC §6). Not a mode, so it is resolved before the mode lookup.
export const IMPORT_SEGMENT = 'import';

// The control point tool (step 9). Dev server only: `import.meta.env.DEV` is false in every build.
export const GEOREF_TOOL_SEGMENT = 'georef';

// Fråga (BESLUT 2026-12-25). Not a mode either; only with profile.features.chat.
export const CHAT_SEGMENT = 'fraga';

export type Screen =
  | { kind: 'home' }
  | { kind: 'import' }
  | { kind: 'chat' }
  | { kind: 'georefTool'; mapId: string }
  | { kind: 'mode'; mode: ModeId }
  | { kind: 'branch'; mode: ModeId; branch: BranchId; rest: string[] };

// Which screen a route shows. Anything the profile does not have falls back to the start screen.
export function resolveScreen(profile: Profile, segments: string[]): Screen {
  const [first, second] = segments;
  if (first === IMPORT_SEGMENT && profile.features.import) return { kind: 'import' };
  if (first === CHAT_SEGMENT && profile.features.chat) return { kind: 'chat' };
  if (first === GEOREF_TOOL_SEGMENT && second && import.meta.env.DEV) return { kind: 'georefTool', mapId: second };
  if (!first || !(first in profile.modes)) return { kind: 'home' };
  const mode = first as ModeId;
  if (second && modeOfBranch(profile, second) === mode) {
    return { kind: 'branch', mode, branch: second as BranchId, rest: segments.slice(2) };
  }
  return { kind: 'mode', mode };
}

// Where Back leads. A branch that has its own home button goes straight to the start screen,
// so the user never lands on a middle screen they have not seen. Reads the profile; no profile id checks.
export function backPath(profile: Profile, segments: string[]): string {
  const current = segments[segments.length - 1];
  if (current && (profile.homeButtons as string[]).includes(current)) return '/';
  return parentPath(segments);
}
