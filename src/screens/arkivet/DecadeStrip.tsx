import { useEffect, useRef, useState } from 'react';
import { t } from '../../i18n/t';

export interface StripEntry {
  key: string;
  short: string;
  label: string;
}

/** Scrolls the page to a chapter; the sticky bars are cleared by scroll-margin-top in bildarkiv.css. */
export function jumpTo(key: string): void {
  document.getElementById(`kapitel-${key}`)?.scrollIntoView({ block: 'start' });
}

// The chapter whose top has passed a line a third down the screen is the one being read.
function useActiveChapter(keys: string[]): string | undefined {
  const [active, setActive] = useState<string | undefined>(keys[0]);
  const joined = keys.join('|');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (hit) setActive(hit.target.id.replace(/^kapitel-/, ''));
      },
      { rootMargin: '-33% 0px -66% 0px' },
    );
    for (const key of joined.split('|')) {
      const element = document.getElementById(`kapitel-${key}`);
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [joined]);
  return active;
}

// A sticky strip of decades: tap one to jump to its chapter. The decade being read is marked and kept in view.
export function DecadeStrip({ entries }: { entries: StripEntry[] }) {
  const active = useActiveChapter(entries.map((entry) => entry.key));
  const strip = useRef<HTMLElement>(null);

  useEffect(() => {
    const bar = strip.current;
    const chip = bar?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!bar || !chip) return;
    const left = chip.offsetLeft - (bar.clientWidth - chip.offsetWidth) / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [active]);

  if (entries.length < 2) return null;
  return (
    <nav ref={strip} className="decade-strip" aria-label={t('bildarkivet.jump')}>
      {entries.map((entry) => (
        <button
          key={entry.key}
          type="button"
          className="decade-chip"
          aria-current={entry.key === active ? 'true' : undefined}
          aria-label={entry.label}
          onClick={() => jumpTo(entry.key)}
        >
          {entry.short}
        </button>
      ))}
    </nav>
  );
}
