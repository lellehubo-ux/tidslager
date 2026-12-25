import { BranchEmpty } from '../../components/BranchEmpty';
import { useMemo, useState } from 'react';
import { areasIn, filterByArea, sortByYear } from '../../arkivet/maps';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t, tOr, type StringKey } from '../../i18n/t';
import { recalled, remember, useRestoreScroll } from '../../nav/screenMemory';
import type { ListItem } from '../../types';
import { MapRow } from './MapRow';

export const KARTBOKEN_PATH = '/arkivet/kartboken';

interface ListOptions {
  /** Route the rows link under; Utskrift reuses the list with its own base. */
  base?: string;
  intro?: StringKey;
}

// Kartboken: all maps oldest first, with a filter on area (SPEC §3).
export function Kartboken({ base = KARTBOKEN_PATH, intro = 'kartboken.intro' }: ListOptions) {
  const { state, retry } = useJson<ListItem[]>('kartor.json');
  return (
    <LoadState state={state} retry={retry}>
      {(items) => <KartList items={items} base={base} intro={intro} />}
    </LoadState>
  );
}

function KartList({ items, base, intro }: { items: ListItem[]; base: string; intro: StringKey }) {
  const MEMORY_KEY = base.slice(1);
  // The chosen area is remembered only for a trip to a map and back (see screenMemory).
  const [area, setAreaState] = useState<string | null>(() => recalled(MEMORY_KEY).area);
  const setArea = (next: string | null) => {
    remember(MEMORY_KEY, { area: next });
    setAreaState(next);
  };
  useRestoreScroll(MEMORY_KEY);
  const sorted = useMemo(() => sortByYear(items), [items]);
  const areas = useMemo(() => areasIn(items), [items]);
  const shown = useMemo(() => filterByArea(sorted, area), [sorted, area]);

  return (
    <div>
      <p>{t(intro)}</p>
      <div role="group" aria-label={t('kartboken.filter.heading')} className="filter-chips">
        <button type="button" className="chip" aria-pressed={area === null} onClick={() => setArea(null)}>
          {t('kartboken.filter.all')}
        </button>
        {areas.map((id) => (
          <button key={id} type="button" className="chip" aria-pressed={area === id} onClick={() => setArea(id)}>
            {tOr(`area.${id}`, id)}
          </button>
        ))}
      </div>
      <p className="meta" role="status">
        {t('kartboken.count', { count: shown.length })}
      </p>
      {shown.length === 0 ? (
        <BranchEmpty branch="kartboken" onShowAll={() => setArea(null)} />
      ) : (
        <ul className="map-list">
          {shown.map((item) => (
            <MapRow key={item.id} item={item} base={base} />
          ))}
        </ul>
      )}
    </div>
  );
}
