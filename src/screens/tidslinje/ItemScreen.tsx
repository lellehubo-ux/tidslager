import { ItemLookup } from '../../components/ItemLookup';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { findDecade } from '../../tidslinje/timeline';
import type { AreaIndex } from '../../types';

// An item opened from the timeline: looked up in the decade's files.
export function ItemScreen({ area, decade, id }: { area: string; decade: string; id: string }) {
  const { state, retry } = useJson<AreaIndex>(`omraden/${area}/index.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(index) => {
        const entry = findDecade(index, decade);
        return entry ? <ItemLookup dir={`omraden/${area}`} files={entry.files} id={Number(id)} /> : <p>{t('tidslinje.notFound')}</p>;
      }}
    </LoadState>
  );
}
