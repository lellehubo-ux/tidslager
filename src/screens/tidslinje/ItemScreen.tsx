import { ItemLookup } from '../../components/ItemLookup';
import { ListItemSeries } from '../../components/ListItemSeries';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { findDecade, TIDSLINJE_PATH } from '../../tidslinje/timeline';
import type { AreaIndex } from '../../types';

// An item opened from the timeline: looked up in the decade's files, with steps through the rest of the decade
// in the order DecadeScreen lists it. Maps step too (they open in the map view).
export function ItemScreen({ area, decade, id }: { area: string; decade: string; id: string }) {
  const { state, retry } = useJson<AreaIndex>(`omraden/${area}/index.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(index) => {
        const entry = findDecade(index, decade);
        if (!entry) return <p>{t('tidslinje.notFound')}</p>;
        const dir = `omraden/${area}`;
        return (
          <ListItemSeries dir={dir} files={entry.files} id={Number(id)} base={`${TIDSLINJE_PATH}/${encodeURIComponent(area)}/${decade}`}>
            <ItemLookup dir={dir} files={entry.files} id={Number(id)} />
          </ListItemSeries>
        );
      }}
    </LoadState>
  );
}
