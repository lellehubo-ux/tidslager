import { useEffect, useRef, type ReactNode, type TouchEvent } from 'react';
import { t } from '../i18n/t';
import { replaceRoute } from '../nav/historyStack';
import { premium } from '../profile/look';
import { isTypingTarget, keyStep, stepOf, swipeStep, type Direction, type Step } from './itemSeries';

interface Props {
  /** Ids of the series in the order the list shows them. Undefined while the list is loading. */
  ids: readonly number[] | undefined;
  current: number;
  /** Route path (without '#') of an item in the series. */
  hrefFor: (id: number) => string;
  /** Warms the cache for a neighbour, so the next step shows at once. */
  preload?: (id: number) => void;
  children: ReactNode;
}

// An opened item with "Föregående" and "Nästa" through the rest of its list (Platsens tidslinje, Bildarkivet,
// street albums). Each step replaces the history entry, so Back returns to the list, not through every picture.
// The arrow keys step too, and in the premium look a swipe on the picture; the buttons always stay (enkel rule).
export function ItemSeries({ ids, current, hrefFor, preload, children }: Props) {
  const step = ids ? stepOf(ids, current) : undefined;
  const go = (direction: Direction) => {
    const to = step?.[direction];
    if (to !== undefined) replaceRoute(hrefFor(to));
  };
  // The listener reads the latest step through a ref, so it is added once and not on every step.
  const goRef = useRef(go);
  goRef.current = go;
  const usable = step !== undefined && step.total > 1;

  useEffect(() => {
    if (!usable) return;
    const onKey = (event: KeyboardEvent) => {
      const direction = keyStep(event);
      if (!direction || isTypingTarget(event.target)) return;
      // A full-screen map or an open sheet owns the keys.
      if (document.documentElement.classList.contains('map-fullscreen-open')) return;
      if ((event.target as Element | null)?.closest?.('[role="dialog"]')) return;
      event.preventDefault();
      goRef.current(direction);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [usable]);

  // `preload` is rebuilt by the caller on every render; only a change of neighbours should run it.
  const preloadRef = useRef(preload);
  preloadRef.current = preload;
  const prev = step?.prev;
  const next = step?.next;
  useEffect(() => {
    const warm = preloadRef.current;
    if (!warm) return;
    if (next !== undefined) warm(next);
    if (prev !== undefined) warm(prev);
  }, [prev, next]);

  const swipe = useSwipe(go);

  if (!usable) return <>{children}</>;
  return (
    <div className="item-series">
      <StepBar step={step} go={go} live />
      <div className="item-series-body" {...(premium ? swipe : {})}>
        {children}
      </div>
      <StepBar step={step} go={go} />
    </div>
  );
}

function StepBar({ step, go, live = false }: { step: Step<number>; go: (direction: Direction) => void; live?: boolean }) {
  return (
    <nav className="item-stepper" aria-label={t('step.nav')}>
      <StepButton direction="prev" enabled={step.prev !== undefined} go={go} />
      <p className="item-stepper-position" aria-live={live ? 'polite' : undefined}>
        {t('step.position', { position: step.position.toLocaleString('sv'), total: step.total.toLocaleString('sv') })}
      </p>
      <StepButton direction="next" enabled={step.next !== undefined} go={go} />
    </nav>
  );
}

// aria-disabled instead of disabled at the ends, so keyboard focus is not dropped when the last step is taken.
function StepButton({ direction, enabled, go }: { direction: Direction; enabled: boolean; go: (direction: Direction) => void }) {
  return (
    <button type="button" className={`action-button item-stepper-${direction}`} aria-disabled={!enabled}
      onClick={() => enabled && go(direction)}>
      {direction === 'prev' && <span aria-hidden="true">←</span>} {t(`step.${direction}`)}{' '}
      {direction === 'next' && <span aria-hidden="true">→</span>}
    </button>
  );
}

// A one-finger horizontal swipe on the picture. Not on a zoomable map, where the finger pans the map.
function useSwipe(go: (direction: Direction) => void) {
  const start = useRef<{ x: number; y: number; at: number } | null>(null);
  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const target = event.target as Element;
    const onPicture = target.closest('.map-detail-map') && !target.closest('.zoom-frame, button, a');
    const touch = event.touches[0];
    start.current = event.touches.length === 1 && onPicture && touch ? { x: touch.clientX, y: touch.clientY, at: Date.now() } : null;
  };
  const onTouchMove = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length > 1) start.current = null; // a pinch, not a swipe
  };
  const onTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const from = start.current;
    start.current = null;
    const touch = event.changedTouches[0];
    if (!from || !touch) return;
    const direction = swipeStep(touch.clientX - from.x, touch.clientY - from.y, Date.now() - from.at);
    if (direction) go(direction);
  };
  return { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel: () => void (start.current = null) };
}
