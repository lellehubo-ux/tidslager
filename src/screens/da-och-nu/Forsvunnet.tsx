import { BranchEmpty } from '../../components/BranchEmpty';
import { DetailCard } from '../../components/DetailCard';
import { ItemFacts } from '../../components/ItemFacts';
import { PinnedMap, pinStyle } from '../../components/PinnedMap';
import { altText } from '../../components/altText';
import { vanishedPlaces } from '../../content/forsvunnet';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import type { GeorefFile, MapDetail, VanishedPlace } from '../../types';

export const FORSVUNNET_PATH = '/da-och-nu/forsvunnet';

// Försvunnet Stockholm: places that are gone, told only from the posts' own texts, shown on an old map
// where the map names them. forsvunnet/<placeId>.
export function Forsvunnet({ rest }: { rest: string[] }) {
  const [placeId] = rest;
  if (!placeId) return <PlaceList />;
  const place = vanishedPlaces.find((p) => p.id === placeId);
  return place ? <Place place={place} /> : <p>{t('forsvunnet.notFound')}</p>;
}

function PlaceList() {
  useRestoreScroll(FORSVUNNET_PATH.slice(1));
  return (
    <section>
      <p>{t('forsvunnet.intro')}</p>
      {vanishedPlaces.length === 0 ? (
        <BranchEmpty branch="forsvunnet" />
      ) : (
        <ul className="link-list">
          {vanishedPlaces.map((place) => (
            <li key={place.id}>
              <a className="text-link" href={`#${FORSVUNNET_PATH}/${place.id}`}>
                {place.title}
              </a>
              {!place.approved && <span className="meta"> {t('home.dagens.draft')}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Place({ place }: { place: VanishedPlace }) {
  return (
    <article className="vanished-place">
      <h2>{place.title}</h2>
      {!place.approved && <p className="draft-note">{t('home.dagens.draft')}</p>}
      <p className="description">{place.text}</p>
      {place.onMap && <OnMap onMap={place.onMap} />}
      {place.itemIds.map((id) => (
        <DetailCard key={id} id={id} />
      ))}
    </article>
  );
}

function OnMap({ onMap }: { onMap: NonNullable<VanishedPlace['onMap']> }) {
  const georef = useJson<GeorefFile>(`georef/${onMap.mapId}.json`);
  const map = useJson<MapDetail>(`kartor/${onMap.mapId}.json`);
  return (
    <LoadState state={georef.state} retry={georef.retry}>
      {(file) => (
        <LoadState state={map.state} retry={map.retry}>
          {(item) =>
            item.zoom ? (
              <section>
                <h3>{t('forsvunnet.onMap', { title: item.title })}</h3>
                <PinnedMap zoom={item.zoom} width={file.image.width} height={file.image.height} alt={altText(item)}>
                  <span
                    className="pin"
                    role="img"
                    aria-label={t('forsvunnet.mapLabel', { label: onMap.mapLabel })}
                    style={pinStyle(onMap.px, onMap.py, file.image.width, file.image.height)}
                  />
                </PinnedMap>
                <p className="meta">{t('forsvunnet.mapLabel', { label: onMap.mapLabel })}</p>
                <ItemFacts item={item} />
              </section>
            ) : null
          }
        </LoadState>
      )}
    </LoadState>
  );
}
