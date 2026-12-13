import { CatalogImage } from '../../components/CatalogImage';
import { ItemFacts } from '../../components/ItemFacts';
import { altText } from '../../components/altText';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import type { MapDetail } from '../../types';

// Map view: zoom image with pinch zoom, then every source field the citation rule asks for (SPEC §3).
export function KartDetail({ id }: { id: string }) {
  const { state, retry } = useJson<MapDetail>(`kartor/${id}.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(item) => <DetailBody item={item} />}
    </LoadState>
  );
}

function DetailBody({ item }: { item: MapDetail }) {
  return (
    <article>
      <CatalogImage thumb={item.thumb} zoom={item.zoom} alt={altText(item)} zoomable />
      <h2>{item.title}</h2>
      <p className="meta">{item.year.label !== '-' ? item.year.label : item.madeAt}</p>
      {item.description && <p className="description">{item.description}</p>}
      <ItemFacts item={item} />
    </article>
  );
}
