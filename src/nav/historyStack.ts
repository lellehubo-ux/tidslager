// Mirror of the in-app part of the browser history, so that Back can step back instead of
// adding an entry. Otherwise the phone's back gesture or Alt+Left after Back leads into the
// screen just left (step 7 browser test, H4).
//
// Each history entry gets a running index in history.state, and the paths are kept in
// sessionStorage by index. Both survive a reload, which happens when the user comes back
// from a document or Stockholmskällan opened in the same window (E5/E8).

const STORAGE_KEY = 'tidslager-history';
const STATE_KEY = 'tidslagerIdx';

export interface Tracked {
  paths: string[]; // paths[i] is the screen of the entry with index i
  idx: number; // index of the current entry
}

/** "#/arkivet/kartboken/", "/arkivet/kartboken" and "arkivet/kartboken" are the same screen. */
export function normalize(path: string): string {
  return path.replace(/^#/, '').replace(/^\/+|\/+$/g, '');
}

/**
 * Next state after landing on an entry. `entryIdx` is the index stored on the entry, or
 * undefined for a new entry, which is placed after the current one and drops the forward part.
 */
export function land(tracked: Tracked, entryIdx: number | undefined, path: string): Tracked {
  const current = normalize(path);
  if (entryIdx !== undefined && entryIdx >= 0 && entryIdx < tracked.paths.length) {
    const paths = [...tracked.paths];
    paths[entryIdx] = current;
    return { paths, idx: entryIdx };
  }
  const idx = tracked.paths.length === 0 ? 0 : tracked.idx + 1;
  return { paths: [...tracked.paths.slice(0, idx), current], idx };
}

/** True when the screen Back leads to is the entry right before the current one. */
export function canStepBack(tracked: Tracked, to: string): boolean {
  return tracked.idx >= 1 && tracked.paths[tracked.idx - 1] === normalize(to);
}

/** Next state after the current entry is replaced by `path` (stepping through a series): same index, new path. */
export function replaceCurrent(tracked: Tracked, path: string): Tracked {
  if (tracked.paths.length === 0) return { paths: [normalize(path)], idx: 0 };
  const paths = [...tracked.paths];
  paths[tracked.idx] = normalize(path);
  return { paths, idx: tracked.idx };
}

let tracked: Tracked = { paths: [], idx: 0 };

function entryIndex(): number | undefined {
  const value = (window.history.state as Record<string, unknown> | null)?.[STATE_KEY];
  return typeof value === 'number' ? value : undefined;
}

function load(): Tracked {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? 'null') as Tracked | null;
    if (saved && Array.isArray(saved.paths) && typeof saved.idx === 'number') return saved;
  } catch {
    // Storage blocked or damaged: start over, Back then works as a plain link.
  }
  return { paths: [], idx: 0 };
}

function save(): void {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(tracked));
  } catch {
    // Storage blocked: tracking still works until the next reload.
  }
}

function onLand(): void {
  const idx = entryIndex();
  tracked = land(tracked, idx, window.location.hash);
  // Also re-tag an entry whose index the mirror could not honour (storage cleared), so it stays in step.
  if (idx !== tracked.idx) {
    window.history.replaceState({ ...(window.history.state ?? {}), [STATE_KEY]: tracked.idx }, '');
  }
  save();
}

/** Starts tracking. Called once at start-up, before the first render. */
export function trackHistory(): void {
  // history.back() would otherwise let the browser restore scroll too, racing the app's screen memory.
  window.history.scrollRestoration = 'manual';
  // An entry without an index is a fresh start (new tab, typed address): forget older paths.
  tracked = entryIndex() === undefined ? { paths: [], idx: 0 } : load();
  onLand();
  window.addEventListener('hashchange', onLand);
}

/** Goes to `to`: a step back in the history when possible, otherwise a normal link. */
export function goBack(to: string): void {
  if (canStepBack(tracked, to)) {
    window.history.back();
  } else {
    window.location.hash = `#${to}`;
  }
}

/**
 * Shows `to` in place of the current entry, so stepping through a series of pictures never piles up history:
 * Back still returns to the list. history.replaceState keeps the entry's index but does not fire hashchange,
 * so the event is sent by hand and every listener (the route, onLand) sees the new screen.
 */
export function replaceRoute(to: string): void {
  tracked = replaceCurrent(tracked, to);
  window.history.replaceState({ ...(window.history.state ?? {}), [STATE_KEY]: tracked.idx }, '', `#${to}`);
  save();
  window.dispatchEvent(new Event('hashchange'));
}
