import { LoadState } from '../data/LoadState';
import { useJson } from '../data/useJson';
import type { MapDetail } from '../types';
import { CatalogImage } from './CatalogImage';
import { ItemFacts } from './ItemFacts';
import { altText } from './altText';

// One post from public/data/dagens/<id>.json (curated content: Dagens, Försvunnet, Promenader) with every source field.
export function DetailCard({ id, heading = true }: { id: number; heading?: boolean }) {
  const { state, retry } = useJson<MapDetail>(`dagens/${id}.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(item) => (
        <section className="vanished-item">
          <CatalogImage thumb={item.thumb} zoom={item.zoom} alt={altText(item)} />
          {heading && <h3>{item.title}</h3>}
          <ItemFacts item={item} />
        </section>
      )}
    </LoadState>
  );
}
