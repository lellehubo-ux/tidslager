import { useEffect } from 'react';

// Remembers how far each screen was scrolled, so Back from a map returns to the same place in the list.
const positions = new Map<string, number>();

export const rememberScroll = (routeKey: string, y: number): void => {
  positions.set(routeKey, y);
};

export const recalledScroll = (routeKey: string): number => positions.get(routeKey) ?? 0;

// Call from a list screen once its content is on the page (the data loads after the route changes).
export function useRestoreScroll(routeKey: string): void {
  useEffect(() => {
    window.scrollTo(0, recalledScroll(routeKey));
  }, [routeKey]);
}
