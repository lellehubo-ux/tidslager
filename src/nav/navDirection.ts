// Which way a route change moves, for the page transition of the premium look (DESIGN-V2 §6.1).
export type NavDirection = 'push' | 'pop' | 'tab' | 'none';

export function navDirection(prev: string[], next: string[]): NavDirection {
  if (prev.length === 0 && next.length === 0) return 'none';
  if (prev.length === 0 || next.length === 0 || prev[0] !== next[0]) return 'tab';
  if (next.length > prev.length) return 'push';
  if (next.length < prev.length) return 'pop';
  return 'none';
}
