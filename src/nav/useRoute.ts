import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { premium } from '../profile/look';
import { navDirection } from './navDirection';
import { parsePath } from './routes';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

type TransitionDocument = Document & { startViewTransition?: (update: () => void) => unknown };

// Premium look: a route change slides like a native push or pop, or cross-fades between tabs (DESIGN-V2 §6.1).
// Skipped without View Transitions support and under reduced motion. Several components read the route, so one
// shared listener starts one transition and updates them all inside it.
const listeners = new Set<() => void>();
let previous: string[] = [];

function notifyAll(): void {
  for (const listener of listeners) listener();
}

function onHashChange(): void {
  const next = parsePath(window.location.hash);
  const dir = navDirection(previous, next);
  previous = next;
  const doc = document as TransitionDocument;
  if (doc.startViewTransition && dir !== 'none' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.dataset.nav = dir;
    doc.startViewTransition(() => flushSync(notifyAll));
  } else {
    notifyAll();
  }
}

function subscribeWithTransitions(onChange: () => void): () => void {
  if (listeners.size === 0) {
    previous = parsePath(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
  }
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) window.removeEventListener('hashchange', onHashChange);
  };
}

const getSnapshot = () => window.location.hash;

// Current route as path segments. Re-renders on hash changes.
export function useRoute(): string[] {
  const hash = useSyncExternalStore(premium ? subscribeWithTransitions : subscribe, getSnapshot);
  return parsePath(hash);
}
