import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { IconChevron, IconChevronLeft } from '../../components/icons';
import { useDagensItem } from '../../content/useDagens';
import { t } from '../../i18n/t';
import { useSentinel } from '../../nav/AppBar';
import type { DailyStory } from '../../types';
import { HeroSlide } from './HeroSlide';
import { StoryPaper } from './StoryPaper';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The premium Home hero as a slideshow (Lelle 2026-12-25): today's story first, then every other approved story in
// the order the coming days show them. A native scroll-snap track for swiping, plus visible Föregående/Nästa
// buttons, a "3 / 30" counter and the arrow keys. No autoplay. The story paper below follows the current slide.
export function HeroSlides({ stories }: { stories: DailyStory[] }) {
  const sentinel = useSentinel();
  const track = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  // A retry remounts the slide and the paper of that story, so both fetch again (the request is shared).
  const [attempts, setAttempts] = useState<Record<string, number>>({});
  const total = stories.length;
  const current = stories[index] ?? stories[0];

  // The scroll position decides the current slide, so a swipe, a button and a key all end in the same place.
  const onScroll = useCallback(() => {
    const el = track.current;
    if (!el || el.clientWidth === 0) return;
    const next = Math.min(total - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    setIndex((prev) => (prev === next ? prev : next));
  }, [total]);

  const go = (target: number) => {
    const el = track.current;
    if (!el || target < 0 || target >= total) return;
    el.scrollTo({ left: target * el.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(index + (event.key === 'ArrowRight' ? 1 : -1));
  };

  const retry = (id: string) => setAttempts((a) => ({ ...a, [id]: (a[id] ?? 0) + 1 }));
  if (!current) return null;
  const attempt = (id: string) => attempts[id] ?? 0;

  return (
    <div className="home-story">
      <section className="hero hero-slides" aria-roledescription={t('home.slides.role')} aria-labelledby="hero-title"
        onKeyDown={onKeyDown}>
        <h1 id="hero-title" className="visually-hidden">{t('home.dagens.heading')}</h1>
        <div className="hero-track" ref={track} onScroll={onScroll} tabIndex={0} aria-label={t('home.dagens.heading')}>
          {stories.map((story, i) => (
            <HeroSlide key={`${story.id}-${attempt(story.id)}`} story={story} position={i} total={total}
              active={i === index} near={Math.abs(i - index) <= 1} onRetry={() => retry(story.id)} />
          ))}
        </div>
        {total > 1 && (
          <div className="hero-slides-nav">
            <button type="button" className="glass-button" onClick={() => go(index - 1)} disabled={index === 0}
              aria-label={t('home.slides.prev')}><IconChevronLeft /></button>
            <span className="hero-slides-count" aria-hidden="true">{index + 1} / {total}</span>
            <button type="button" className="glass-button" onClick={() => go(index + 1)} disabled={index === total - 1}
              aria-label={t('home.slides.next')}><IconChevron /></button>
          </div>
        )}
        <p className="visually-hidden" aria-live="polite">{t('home.slides.slide', { n: index + 1, total })}</p>
        <div ref={sentinel} className="hero-sentinel" aria-hidden="true" />
      </section>
      <SlidePaper key={`${current.id}-${attempt(current.id)}`} story={current} />
    </div>
  );
}

// The paper shows the current story's own approved text, source strip, Spara and Dela, once its file is in.
function SlidePaper({ story }: { story: DailyStory }) {
  const { state } = useDagensItem(story);
  if (state.status !== 'ready') return null;
  return <StoryPaper story={story} item={state.data} />;
}
