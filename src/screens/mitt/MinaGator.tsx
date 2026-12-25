import { BranchEmpty } from '../../components/BranchEmpty';
import { ItemLookup } from '../../components/ItemLookup';
import { ListItemSeries } from '../../components/ListItemSeries';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { cityMapsFor, findStreet, parishMapsFor, streetOfPlace, yearRange } from '../../personal/places';
import type { ListItem, MyPlace, StreetIndexEntry } from '../../types';
import { KartDetail } from '../arkivet/KartDetail';
import { MapRow } from '../arkivet/MapRow';
import { CatalogueLoad, PrivateLoad } from './loaders';
import { MINA_GATOR_PATH } from './paths';
import { PlacePins } from './PlacePins';
import { StreetAlbum } from './StreetAlbum';

// Mina gator (SPEC §3): places only from the private import. mina-gator/<placeId>/<itemId>.
export function MinaGator({ rest }: { rest: string[] }) {
  return <PrivateLoad>{({ places }) => <MinaGatorBody places={places?.places ?? []} rest={rest} />}</PrivateLoad>;
}

function MinaGatorBody({ places, rest }: { places: MyPlace[]; rest: string[] }) {
  const [placeId, itemId] = rest;
  if (places.length === 0) return <BranchEmpty branch="mina-gator" />;
  if (!placeId) return <PlaceList places={places} />;
  const place = places.find((p) => p.id === placeId);
  if (!place) return <p>{t('minagator.notFound')}</p>;
  return (
    <CatalogueLoad>
      {(streets, maps) =>
        itemId ? <PlaceItem place={place} streets={streets} id={itemId} /> : <PlaceView place={place} streets={streets} maps={maps} />
      }
    </CatalogueLoad>
  );
}

function PlaceList({ places }: { places: MyPlace[] }) {
  useRestoreScroll(MINA_GATOR_PATH.slice(1));
  return (
    <div>
      <p>{t('minagator.intro')}</p>
      <ul className="map-list">
        {places.map((place) => (
          <li key={place.id}>
            <a className="map-row" href={`#${MINA_GATOR_PATH}/${encodeURIComponent(place.id)}`}>
              <span className="map-row-text">
                <span className="map-row-title big-title">{place.name}</span>
                {place.years && <span className="meta">{place.years}</span>}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

// The parish map closest in time, then up to three maps of the whole city from the time.
export function mapsForPlace(maps: ListItem[], place: Pick<MyPlace, 'parish' | 'years'>): ListItem[] {
  const range = yearRange(place.years);
  const found = [...parishMapsFor(maps, place.parish, range).slice(0, 1), ...cityMapsFor(maps, range)];
  return found.filter((map, at) => found.findIndex((m) => m.id === map.id) === at);
}

function PlaceView({ place, streets, maps }: { place: MyPlace; streets: StreetIndexEntry[]; maps: ListItem[] }) {
  const base = `${MINA_GATOR_PATH}/${encodeURIComponent(place.id)}`;
  const memoryKey = `${MINA_GATOR_PATH.slice(1)}/${place.id}`;
  const street = findStreet(streets, streetOfPlace(place));
  const fromTheTime = mapsForPlace(maps, place);
  useRestoreScroll(memoryKey);

  return (
    <div>
      <h2>{place.name}</h2>
      {place.years && <p className="meta">{place.years}</p>}
      {place.note && <p className="description">{place.note}</p>}
      {fromTheTime.length > 0 && (
        <section>
          <h3>{t('minagator.maps')}</h3>
          <ul className="map-list">
            {fromTheTime.map((map) => (
              <MapRow key={map.id} item={map} base={base} />
            ))}
          </ul>
        </section>
      )}
      <PlacePins place={place} maps={maps} base={base} />
      <section>
        {street ? (
          <>
            <h3>{t('album.heading', { street: street.name })}</h3>
            <StreetAlbum slug={street.slug} base={base} memoryKey={memoryKey} />
          </>
        ) : (
          <p>{t('minagator.noStreet')}</p>
        )}
      </section>
    </div>
  );
}

// An item from the album or a map from the time. Maps not in the street file open in the map view.
function PlaceItem({ place, streets, id }: { place: MyPlace; streets: StreetIndexEntry[]; id: string }) {
  const street = findStreet(streets, streetOfPlace(place));
  const map = <KartDetail id={id} />;
  if (!street) return map;
  const files = [`${street.slug}.json`];
  // Steps only through the street album; a map from the time or a pin is not in it and shows no steps.
  return (
    <ListItemSeries dir="gator" files={files} id={Number(id)} base={`${MINA_GATOR_PATH}/${encodeURIComponent(place.id)}`}>
      <ItemLookup dir="gator" files={files} id={Number(id)} notFound={map} />
    </ListItemSeries>
  );
}
