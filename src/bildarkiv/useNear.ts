import { useEffect, useState, type RefObject } from 'react';

// True once the element has come within `margin` of the screen, and stays true: a chapter loads its pictures
// shortly before it scrolls into view and keeps them. Without IntersectionObserver everything counts as near.
export function useNear(ref: RefObject<Element | null>, margin = '900px 0px'): boolean {
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const element = ref.current;
    if (near || !element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, margin, near]);
  return near;
}

// Calls `onReach` when the element comes into view from below while scrolling down. Coming back up past it does
// nothing, so cards are never added above what the reader is looking at. `generation` re-arms it after each call.
export function useReachedFromBelow(ref: RefObject<Element | null>, onReach: () => void, generation: unknown): void {
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && entry.boundingClientRect.top > window.innerHeight * 0.35) onReach();
      },
      { rootMargin: '0px 0px 600px 0px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, onReach, generation]);
}
