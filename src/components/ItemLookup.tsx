import type { ReactNode } from 'react';
import { LoadState } from '../data/LoadState';
import { useJson } from '../data/useJson';
import { t } from '../i18n/t';
import { KartDetail } from '../screens/arkivet/KartDetail';
import { findItem, isMap } from '../tidslinje/timeline';
import type { ListItem, PagedList } from '../types';
import { CatalogImage } from './CatalogImage';
import { ItemFacts } from './ItemFacts';
import { altText } from './altText';
import { ShareButton } from '../share/ShareButton';

// An item opened from a list (timeline, street album). Maps get the full map view; other types are found in the
// list files, which are already cached from the list, and shown with their source fields. Files are searched one at
// a time; when only the first is known, the rest come from its `pages`.
export function ItemLookup({
  dir,
  files,
  id,
  notFound = <p>{t('tidslinje.notFound')}</p>,
}: {
  dir: string;
  files: string[];
  id: number;
  notFound?: ReactNode;
}) {
  const { state, retry } = useJson<PagedList>(`${dir}/${files[0]}`);
  return (
    <LoadState state={state} retry={retry}>
      {(list) => {
        const item = findItem(list.items, id);
        if (item) return isMap(item) ? <KartDetail id={String(item.id)} /> : <ItemView item={item} />;
        const rest = files.length > 1 ? files.slice(1) : (list.pages ?? []);
        if (rest.length > 0) return <ItemLookup dir={dir} files={rest} id={id} notFound={notFound} />;
        return notFound;
      }}
    </LoadState>
  );
}

export function ItemView({ item }: { item: ListItem }) {
  return (
    <article className="map-detail">
      <div className="map-detail-map">
        <CatalogImage thumb={item.thumb} alt={altText(item)} />
      </div>
      <div className="map-detail-text">
        <h2>{item.title}</h2>
        <p className="meta">
          {item.type}
          {item.year.label !== '-' && `, ${item.year.label}`}
        </p>
        <ItemFacts item={item} />
        <ShareButton item={item} />
      </div>
    </article>
  );
}
