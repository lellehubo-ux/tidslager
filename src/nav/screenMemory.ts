import { useEffect, useLayoutEffect } from 'react';
import { parsePath } from './routes';

// What a list screen remembers so that Back from a map lands on the same place: scroll position, chosen area,
// how many rows of a long list were shown ("Visa fler") and the search text (Släkten).
// The memory lives only while the user stays on the screen or below it (the map views). Leaving for anywhere
// else wipes it, so a new visit starts at the top with "Alla".
interface Memory {
  scrollY: number;
  area: string | null;
  rows?: number;
  query?: string;
}

const memory = new Map<string, Memory>();

export const recalled = (routeKey: string): Memory => memory.get(routeKey) ?? { scrollY: 0, area: null };

export const hasMemory = (routeKey: string): boolean => memory.has(routeKey);

export function remember(routeKey: string, patch: Partial<Memory>): void {
  memory.set(routeKey, { ...recalled(routeKey), ...patch });
}

// Called on every route change: keeps the memory of the new screen and of its parents, drops the rest.
export function forgetUnlessAncestor(newKey: string): void {
  for (const key of [...memory.keys()]) {
    if (key !== newKey && !newKey.startsWith(`${key}/`)) memory.delete(key);
  }
}

const currentKey = (): string => parsePath(window.location.hash).join('/');

// Saves the scroll position while the screen is shown. Ignores scroll events after the route has changed,
// because the browser clamps the position when the next screen is shorter.
export function useRememberScroll(routeKey: string): void {
  useEffect(() => {
    const onScroll = () => {
      if (currentKey() === routeKey) remember(routeKey, { scrollY: window.scrollY });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [routeKey]);
}

// Call from a list screen once its content is on the page (the data may arrive after the route change).
export function useRestoreScroll(routeKey: string): void {
  useLayoutEffect(() => {
    window.scrollTo(0, recalled(routeKey).scrollY);
  }, [routeKey]);
  useRememberScroll(routeKey);
}
