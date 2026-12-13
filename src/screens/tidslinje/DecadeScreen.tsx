import { useState } from 'react';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { recalled, remember, useRestoreScroll } from '../../nav/screenMemory';
import { decadeLabel, findDecade, neighbours, pagesToShow, TIDSLINJE_PATH } from '../../tidslinje/timeline';
import type { AreaIndex, DecadeList } from '../../types';
import { MapRow } from '../arkivet/MapRow';
import { areaName, countText } from './Tidslinje';

// One decade of one area: maps and pictures mixed, oldest first (SPEC §3). Only this decade is fetched,
// and a decade split into several files shows one file at a time behind "Visa fler".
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
  // The route key, so that Back from an item restores pages and scroll (see screenMemory).
  const memoryKey = base.slice(1);
  const [pages, setPagesState] = useState(() => pagesToShow(recalled(memoryKey).pages, entry?.files.length ?? 1));
  useRestoreScroll(memoryKey);

  if (!entry) return <p>{t('tidslinje.notFound')}</p>;
  const showMore = () => {
    remember(memoryKey, { pages: pages + 1 });
    setPagesState(pages + 1);
  };

  return (
    <div>
      <h2>{t('tidslinje.heading', { area: areaName(area), decade: decadeLabel(decade) })}</h2>
      <p className="meta">{countText(entry.count)}</p>
      <DecadeNav index={index} area={area} decade={decade} />
      {entry.files.slice(0, pages).map((file) => (
        <DecadePage key={file} area={area} file={file} base={base} />
      ))}
      {pages < entry.files.length && (
        <button type="button" className="action-button" onClick={showMore}>
          {t('tidslinje.more')}
        </button>
      )}
      <DecadeNav index={index} area={area} decade={decade} />
    </div>
  );
}

function DecadePage({ area, file, base }: { area: string; file: string; base: string }) {
  const { state, retry } = useJson<DecadeList>(`omraden/${area}/${file}`);
  return (
    <LoadState state={state} retry={retry}>
      {(list) => (
        <ul className="map-list">
          {list.items.map((item) => (
            <MapRow key={item.id} item={item} base={base} showType />
          ))}
        </ul>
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
