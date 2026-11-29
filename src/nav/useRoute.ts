import { useSyncExternalStore } from 'react';
import { parsePath } from './routes';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

const getSnapshot = () => window.location.hash;

// Current route as path segments. Re-renders on hash changes.
export function useRoute(): string[] {
  const hash = useSyncExternalStore(subscribe, getSnapshot);
  return parsePath(hash);
}
