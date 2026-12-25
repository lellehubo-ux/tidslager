import { useCallback, useMemo, useRef } from 'react';
import { filterRows, type Chapter } from '../../bildarkiv/pictures';
import { useDecadeRows } from '../../bildarkiv/useDecadeRows';
import { useNear, useReachedFromBelow } from '../../bildarkiv/useNear';
import { t } from '../../i18n/t';
import type { PictureIndex, PictureRow } from '../../types';
import { CardSkeleton, PictureCard, pictureCount } from './PictureCard';

interface Props {
  chapter: Chapter;
  label: string;
  index: PictureIndex;
  /** Pictures in the chapter after the filters (from the index, or the search result). */
  count: number;
  shown: number;
  areaBit: number | null;
  /** Search result for this chapter; without it the chapter loads its own files when it nears the screen. */
  found?: PictureRow[];
  onMore: (chapter: string) => void;
}

// One decade as a chapter: heading, a grid of picture cards and "Visa fler". Cards that are not loaded yet are
// skeletons of the same size, so jumping between decades and coming back from a picture land in the same place.
export function PictureChapter({ chapter, label, index, count, shown, areaBit, found, onMore }: Props) {
  const ref = useRef<HTMLElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const near = useNear(ref);
  const own = useDecadeRows(chapter.entries, near && !found);
  const rows = useMemo(() => {
    if (found) return found;
    if (!own.rows) return undefined;
    return filterRows(chapter.entries.flatMap((entry) => own.rows!.get(entry.decade) ?? []), areaBit, []);
  }, [found, own.rows, chapter, areaBit]);

  const visible = Math.min(shown, rows?.length ?? count);
  const left = (rows?.length ?? count) - visible;
  const grow = useCallback(() => {
    if (rows && left > 0) onMore(chapter.key);
  }, [rows, left, onMore, chapter.key]);
  useReachedFromBelow(more, grow, `${visible}/${rows ? 'ready' : 'waiting'}`);

  return (
    <section ref={ref} className="picture-chapter" id={`kapitel-${chapter.key}`} aria-labelledby={`rubrik-${chapter.key}`}>
      <h2 id={`rubrik-${chapter.key}`} className="picture-chapter-title">
        {label} <span className="picture-chapter-count">{pictureCount(count)}</span>
      </h2>
      {own.failed && !found ? (
        <p className="picture-chapter-error" role="alert">
          {t('bildarkivet.chapterError')}{' '}
          <button type="button" className="text-button" onClick={own.retry}>{t('action.retry')}</button>
        </p>
      ) : (
        <ul className="picture-grid" aria-busy={!rows}>
          {rows
            ? rows.slice(0, visible).map((row) => <PictureCard key={row[0]} row={row} index={index} />)
            : Array.from({ length: visible }, (_, at) => <CardSkeleton key={at} />)}
        </ul>
      )}
      {left > 0 && (
        <button ref={more} type="button" className="action-button is-secondary picture-more" onClick={grow} disabled={!rows}>
          {t('bildarkivet.more', { count: left.toLocaleString('sv'), decade: label })}
        </button>
      )}
    </section>
  );
}
