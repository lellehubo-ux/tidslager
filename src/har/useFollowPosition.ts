import { useCallback, useEffect, useRef, useState } from 'react';
import type { StringKey } from '../i18n/t';

export type Following =
  | { step: 'idle' }
  | { step: 'locating' }
  | { step: 'found'; lat: number; lon: number; accuracyM: number }
  | { step: 'error'; message: StringKey };

const POSITION_ERRORS: Record<number, StringKey> = {
  1: 'fotter.error.denied',
  2: 'fotter.error.unavailable',
  3: 'fotter.error.timeout',
};

// Follows the device position while the screen is open and the user has asked for it (SPEC §6:
// the position stays in memory, never in the route, storage, logs or a request).
export function useFollowPosition(): { following: Following; start: () => void; stop: () => void } {
  const [following, setFollowing] = useState<Following>({ step: 'idle' });
  const watchId = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setFollowing({ step: 'idle' });
  }, []);

  const start = useCallback(() => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    setFollowing({ step: 'locating' });
    watchId.current = navigator.geolocation.watchPosition(
      ({ coords }) =>
        setFollowing({ step: 'found', lat: coords.latitude, lon: coords.longitude, accuracyM: coords.accuracy }),
      (error) => {
        // A timeout while already following keeps the last position; anything else ends following.
        if (error.code !== 3 && watchId.current !== null) {
          navigator.geolocation.clearWatch(watchId.current);
          watchId.current = null;
        }
        setFollowing((prev) =>
          prev.step === 'found' && error.code === 3
            ? prev
            : { step: 'error', message: POSITION_ERRORS[error.code] ?? 'fotter.error.unavailable' },
        );
      },
      { enableHighAccuracy: true, timeout: 20_000, maximumAge: 5_000 },
    );
  }, []);

  useEffect(
    () => () => {
      if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    },
    [],
  );

  return { following, start, stop };
}
