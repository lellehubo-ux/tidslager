// Pure helpers for stepping through the items of a list from an opened item (ItemStepper).

export interface Step<T> {
  /** 1-based position of the current item. */
  position: number;
  total: number;
  prev?: T;
  next?: T;
}

/** Where `current` sits in `ids`, with its neighbours. Undefined when it is not in the series. */
export function stepOf<T>(ids: readonly T[], current: T): Step<T> | undefined {
  const at = ids.indexOf(current);
  if (at === -1) return undefined;
  return {
    position: at + 1,
    total: ids.length,
    prev: at > 0 ? ids[at - 1] : undefined,
    next: at < ids.length - 1 ? ids[at + 1] : undefined,
  };
}

export type Direction = 'prev' | 'next';

interface KeyLike {
  key: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  defaultPrevented: boolean;
}

/**
 * The step an arrow key asks for. Modified keys are left alone (Alt+Left is the browser's Back),
 * and so are keys another handler has already used.
 */
export function keyStep(event: KeyLike): Direction | undefined {
  if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return undefined;
  if (event.key === 'ArrowLeft') return 'prev';
  if (event.key === 'ArrowRight') return 'next';
  return undefined;
}

export const SWIPE_MIN_PX = 60;
export const SWIPE_MAX_MS = 800;

/**
 * The step a finished one-finger swipe asks for: clearly horizontal, long enough and quick enough.
 * Swiping left (finger moves left) shows the next item, as when turning a page.
 */
export function swipeStep(dx: number, dy: number, ms: number): Direction | undefined {
  if (ms > SWIPE_MAX_MS || Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < 1.5 * Math.abs(dy)) return undefined;
  return dx < 0 ? 'next' : 'prev';
}

/** True when the key press belongs to a form field, which uses the arrows itself. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as { tagName?: string; isContentEditable?: boolean } | null;
  if (!el || typeof el.tagName !== 'string') return false;
  return el.isContentEditable === true || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
}
