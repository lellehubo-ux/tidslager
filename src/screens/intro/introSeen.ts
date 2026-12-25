// Whether the first-run intro has been shown on this device (DESIGN-V2 §9). When storage is blocked the intro
// counts as seen: better never to show it than to show it on every start.
const STORAGE_KEY = 'tidslager.introSeen.v1';

export function hasSeenIntro(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

export function markIntroSeen(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1');
  } catch {
    // Storage blocked: hasSeenIntro already answers true, so the intro cannot loop.
  }
}
