import { CatalogImage } from '../../components/CatalogImage';
import { ItemFacts } from '../../components/ItemFacts';
import { altText } from '../../components/altText';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { findDecade, findItem, isMap } from '../../tidslinje/timeline';
import type { AreaIndex, DecadeList, ListItem } from '../../types';
import { KartDetail } from '../arkivet/KartDetail';

// An item opened from the timeline. Maps get the full map view; other types are found in the decade files,
// which are already cached from the list, and shown with their source fields.
export function ItemScreen({ area, decade, id }: { area: string; decade: string; id: string }) {
  const { state, retry } = useJson<AreaIndex>(`omraden/${area}/index.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(index) => {
        const entry = findDecade(index, decade);
        return entry ? <ItemSearch area={area} files={entry.files} id={Number(id)} /> : <p>{t('tidslinje.notFound')}</p>;
      }}
    </LoadState>
  );
}

// Looks through the decade's files one at a time until the item turns up.
function ItemSearch({ area, files, id }: { area: string; files: string[]; id: number }) {
  const { state, retry } = useJson<DecadeList>(`omraden/${area}/${files[0]}`);
  return (
    <LoadState state={state} retry={retry}>
      {(list) => {
        const item = findItem(list.items, id);
        if (item) return isMap(item) ? <KartDetail id={String(item.id)} /> : <ItemView item={item} />;
        if (files.length > 1) return <ItemSearch area={area} files={files.slice(1)} id={id} />;
        return <p>{t('tidslinje.notFound')}</p>;
      }}
    </LoadState>
  );
}

function ItemView({ item }: { item: ListItem }) {
  return (
    <article>
      <CatalogImage thumb={item.thumb} alt={altText(item)} />
      <h2>{item.title}</h2>
      <p className="meta">
        {item.type}
        {item.year.label !== '-' && `, ${item.year.label}`}
      </p>
      <ItemFacts item={item} />
    </article>
  );
}
