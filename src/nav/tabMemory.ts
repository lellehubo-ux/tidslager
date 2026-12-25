// Tab memory (premium look, DESIGN-V2 §1.1): each tab remembers the last screen visited under it during the
// session, so switching tabs returns to where the user was, as native apps do. Kept in sessionStorage
// 'tidslager.tabs' as { [tab]: '/har/promenader' }. Every storage access is guarded; without storage a tab
// simply opens at its root.

const STORAGE_KEY = 'tidslager.tabs';

type Memory = Record<string, string>;

function read(): Memory {
  try {
    const raw = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? '{}') as unknown;
    return raw && typeof raw === 'object' ? (raw as Memory) : {};
  } catch {
    return {};
  }
}

function toPath(segments: string[]): string {
  return `/${segments.map(encodeURIComponent).join('/')}`;
}

/** Remembers `segments` as the last route of its tab (the first segment). The start screen is never stored. */
export function rememberRoute(segments: string[]): void {
  const [tab] = segments;
  if (!tab) return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...read(), [tab]: toPath(segments) }));
  } catch {
    // Storage blocked: tabs open at their root.
  }
}

/** True when `segments` is the root screen of `tab` ('' is Start). */
export function isTabRoot(tab: string, segments: string[]): boolean {
  if (tab === '') return segments.length === 0;
  return segments.length === 1 && segments[0] === tab;
}

/**
 * Where the tab link leads. Start always leads to '#/'. The active tab leads to its root (a second tap goes home);
 * any other tab leads to its remembered screen, or its root.
 */
export function tabHref(tab: string, current: string[]): string {
  if (tab === '') return '#/';
  if (current[0] === tab) return `#/${tab}`;
  const remembered = read()[tab];
  return typeof remembered === 'string' && remembered.startsWith(`/${tab}`) ? `#${remembered}` : `#/${tab}`;
}
