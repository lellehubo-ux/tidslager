import { useEffect, useRef } from 'react';
import { DetailCard } from '../../components/DetailCard';
import { Sheet } from '../../components/Sheet';
import { t } from '../../i18n/t';
import type { Walk } from '../../types';

interface Props {
  walk: Walk;
  /** The open stop, or null when the sheet is closed. */
  index: number | null;
  onClose: () => void;
  onGo: (index: number) => void;
}

// One stop of a walk in a bottom sheet (premium look): its text, picture and every source field, so a tap on a
// number on the map shows the story at once instead of far down the page. Next and previous stop move along the
// walk without closing the sheet.
export function WalkStopSheet({ walk, index, onClose, onGo }: Props) {
  const stop = index !== null ? walk.stops[index] : undefined;
  const count = walk.stops.length;
  const body = useRef<HTMLDivElement | null>(null);
  // A new stop starts at the top of the sheet.
  useEffect(() => {
    body.current?.closest('.sheet-inner')?.scrollTo({ top: 0 });
  }, [index]);
  return (
    <Sheet open={stop !== undefined} onClose={onClose}
      title={stop && index !== null ? t('walk.stopTitle', { n: index + 1, name: stop.name }) : ''}>
      {stop && index !== null && (
        <div className="walk-stop-sheet" ref={body}>
          <p className="description">{stop.text}</p>
          <DetailCard key={stop.itemId} id={stop.itemId} heading={false} />
          <div className="action-row walk-stop-nav">
            {index > 0 && (
              <button type="button" className="action-button is-secondary" onClick={() => onGo(index - 1)}>
                ‹ {t('walk.prevStop')}
              </button>
            )}
            {index < count - 1 && (
              <button type="button" className="action-button is-primary" onClick={() => onGo(index + 1)}>
                {t('walk.nextStop')} ›
              </button>
            )}
          </div>
        </div>
      )}
    </Sheet>
  );
}
