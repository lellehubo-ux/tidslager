import { useState } from 'react';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { recalled, remember, useRestoreScroll } from '../../nav/screenMemory';
import { decadeLabel, findDecade, neighbours, ROWS_PER_STEP, rowsToShow, TIDSLINJE_PATH } from '../../tidslinje/timeline';
import type { AreaIndex, DecadeList } from '../../types';
import { MapRow } from '../arkivet/MapRow';
import { areaName, countText } from './Tidslinje';

// One decade of one area: maps and pictures mixed, oldest first (SPEC §3). Only this decade is fetched.
// Rows come ROWS_PER_STEP at a time behind "Visa fler"; a decade split into several files fetches the next file
// only when the rows reach it.
export function DecadeScreen({ area, decade }: { area: string; decade: string }) {
  const { state, retry } = useJson<AreaIndex>(`omraden/${area}/index.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(index) => <DecadeBody index={index} area={area} decade={decade} />}
    </LoadState>
  );
}

function DecadeBody({ index, area, decade }: { index: AreaIndex; area: string; decade: string }) {
  const entry = findDecade(index, decade);
  const base = `${TIDSLINJE_PATH}/${encodeURIComponent(area)}/${decade}`;
  // The route key, so that Back from an item restores rows and scroll (see screenMemory).
  const memoryKey = base.slice(1);
  const [rows, setRowsState] = useState(() => rowsToShow(recalled(memoryKey).rows, entry?.count ?? 0));
  useRestoreScroll(memoryKey);

  if (!entry) return <p>{t('tidslinje.notFound')}</p>;
  const showMore = () => {
    const next = rowsToShow(rows + ROWS_PER_STEP, entry.count);
    remember(memoryKey, { rows: next });
    setRowsState(next);
  };

  return (
    <div>
      <h2>{t('tidslinje.heading', { area: areaName(area), decade: decadeLabel(decade) })}</h2>
      <p className="meta">{countText(entry.count)}</p>
      <DecadeNav index={index} area={area} decade={decade} />
      <DecadePage area={area} files={entry.files} limit={rows} base={base} />
      {rows < entry.count && (
        <button type="button" className="action-button" onClick={showMore}>
          {t('tidslinje.more', { count: entry.count - rows })}
        </button>
      )}
      <DecadeNav index={index} area={area} decade={decade} />
    </div>
  );
}

// Shows up to `limit` rows from the first file, then hands what is left of the limit to the next file.
function DecadePage({ area, files, limit, base }: { area: string; files: string[]; limit: number; base: string }) {
  const { state, retry } = useJson<DecadeList>(`omraden/${area}/${files[0]}`);
  return (
    <LoadState state={state} retry={retry}>
      {(list) => (
        <>
          <ul className="map-list">
            {list.items.slice(0, limit).map((item) => (
              <MapRow key={item.id} item={item} base={base} showType />
            ))}
          </ul>
          {limit > list.items.length && files.length > 1 && (
            <DecadePage area={area} files={files.slice(1)} limit={limit - list.items.length} base={base} />
          )}
        </>
      )}
    </LoadState>
  );
}

// Text links to the decades before and after, so moving through time never needs a swipe (enkel rule).
function DecadeNav({ index, area, decade }: { index: AreaIndex; area: string; decade: string }) {
  const { prev, next } = neighbours(index, decade);
  if (!prev && !next) return null;
  const href = (to: string) => `#${TIDSLINJE_PATH}/${encodeURIComponent(area)}/${to}`;
  return (
    <nav className="decade-nav" aria-label={t('tidslinje.decadeNav')}>
      {prev && (
        <a className="action-button" href={href(prev)}>
          <span aria-hidden="true">←</span> {t('tidslinje.prev', { decade: decadeLabel(prev) })}
        </a>
      )}
      {next && (
        <a className="action-button" href={href(next)}>
          {t('tidslinje.next', { decade: decadeLabel(next) })} <span aria-hidden="true">→</span>
        </a>
      )}
    </nav>
  );
}
