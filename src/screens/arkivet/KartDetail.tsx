import { CatalogImage } from '../../components/CatalogImage';
import { ItemFacts } from '../../components/ItemFacts';
import { altText } from '../../components/altText';
import { MapCaption } from '../../components/MapCaption';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import type { MapDetail } from '../../types';
import { ShareButton } from '../../share/ShareButton';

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
    // The two wrappers carry the desktop columns of the premium look; the plain look shows them as plain blocks.
    <article className="map-detail">
      <div className="map-detail-map">
        <CatalogImage thumb={item.thumb} zoom={item.zoom} alt={altText(item)} zoomable caption={<MapCaption items={[item]} />} />
      </div>
      <div className="map-detail-text">
        <h2>{item.title}</h2>
        <p className="meta detail-year">{item.year.label !== '-' ? item.year.label : item.madeAt}</p>
        {item.description && <p className="description">{item.description}</p>}
        <ItemFacts item={item} />
        <ShareButton item={item} />
      </div>
    </article>
  );
}
