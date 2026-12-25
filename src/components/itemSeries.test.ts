import { describe, expect, it } from 'vitest';
import { isTypingTarget, keyStep, stepOf, swipeStep, SWIPE_MAX_MS, SWIPE_MIN_PX } from './itemSeries';

const key = (k: string, extra: Partial<Parameters<typeof keyStep>[0]> = {}) => ({
  key: k, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, defaultPrevented: false, ...extra,
});

describe('stepOf', () => {
  it('gives the position and both neighbours in the middle of the series', () => {
    expect(stepOf([10, 20, 30, 40], 30)).toEqual({ position: 3, total: 4, prev: 20, next: 40 });
  });

  it('has no previous item at the start and no next item at the end', () => {
    expect(stepOf([10, 20, 30], 10)).toEqual({ position: 1, total: 3, prev: undefined, next: 20 });
    expect(stepOf([10, 20, 30], 30)).toEqual({ position: 3, total: 3, prev: 20, next: undefined });
  });

  it('is undefined when the item is not in the series (a map opened from another list)', () => {
    expect(stepOf([10, 20], 99)).toBeUndefined();
  });

  it('handles a series of one', () => {
    expect(stepOf([7], 7)).toEqual({ position: 1, total: 1, prev: undefined, next: undefined });
  });
});

describe('keyStep', () => {
  it('maps the arrow keys to steps', () => {
    expect(keyStep(key('ArrowLeft'))).toBe('prev');
    expect(keyStep(key('ArrowRight'))).toBe('next');
    expect(keyStep(key('ArrowUp'))).toBeUndefined();
  });

  it('leaves Alt+Left (browser Back), other modifiers and used keys alone', () => {
    expect(keyStep(key('ArrowLeft', { altKey: true }))).toBeUndefined();
    expect(keyStep(key('ArrowRight', { ctrlKey: true }))).toBeUndefined();
    expect(keyStep(key('ArrowRight', { metaKey: true }))).toBeUndefined();
    expect(keyStep(key('ArrowRight', { shiftKey: true }))).toBeUndefined();
    expect(keyStep(key('ArrowRight', { defaultPrevented: true }))).toBeUndefined();
  });
});

describe('swipeStep', () => {
  it('turns the page: a swipe to the left shows the next item, to the right the previous one', () => {
    expect(swipeStep(-120, 10, 300)).toBe('next');
    expect(swipeStep(120, -10, 300)).toBe('prev');
  });

  it('ignores short, slow and mostly vertical moves (scrolling)', () => {
    expect(swipeStep(-(SWIPE_MIN_PX - 1), 0, 200)).toBeUndefined();
    expect(swipeStep(-200, 0, SWIPE_MAX_MS + 1)).toBeUndefined();
    expect(swipeStep(-100, 90, 200)).toBeUndefined();
  });
});

describe('isTypingTarget', () => {
  it('is true for form fields and editable text only', () => {
    expect(isTypingTarget({ tagName: 'INPUT' } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true } as unknown as EventTarget)).toBe(true);
    expect(isTypingTarget({ tagName: 'BUTTON' } as unknown as EventTarget)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
