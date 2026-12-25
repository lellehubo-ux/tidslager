import { useEffect, useState, type RefObject } from 'react';

const BAR_HEIGHT = 52;

// True once `sentinel` has scrolled up under the app bar (DESIGN-V2 §2.2). An IntersectionObserver, no scroll
// listeners. Without IntersectionObserver the bar simply stays in its resting state.
export function useScrolledPast(sentinel: RefObject<Element>, key: string): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    setPast(false);
    if (!el || typeof IntersectionObserver === 'undefined') return;
    // The bar's top padding is the resolved safe-area inset (a custom property would still read "env(...)").
    const bar = document.querySelector('.app-bar');
    const safeTop = bar ? parseFloat(getComputedStyle(bar).paddingTop) || 0 : 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setPast(!entry.isIntersecting && entry.boundingClientRect.top < BAR_HEIGHT + safeTop + 1);
      },
      { rootMargin: `-${BAR_HEIGHT + safeTop}px 0px 0px 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [sentinel, key]);
  return past;
}
