import { yearText } from '../../arkivet/maps';
import { IconExternal } from '../../components/icons';
import { t } from '../../i18n/t';
import { NEAR_M } from '../../har/nearby';
import { pinsNearPlace, type PlacePins as Pins } from '../../personal/placePins';
import { profile } from '../../profile';
import type { ListItem, MyPlace } from '../../types';
import '../../theme/placePins.css';

interface Props {
  place: Pick<MyPlace, 'lat' | 'lon'>;
  maps: ListItem[];
  // Route of the place screen; a map opens below it (mina-gator/<placeId>/<mapId>).
  base: string;
}

// Kartprickar (BYGGSEKVENS steg 9): maps Stockholmskällan has marked near an own place. The profile's
// mapPins capability decides whether the section exists (enkel: no). No distances, no map of the place.
export function PlacePins({ place, maps, base }: Props) {
  if (!profile.features.mapPins) return null;
  const pins = pinsNearPlace(maps, place);
  return (
    <section className="place-pins">
      <h3>{t('minagator.pins')}</h3>
      <p role="status" className="place-pins-status">
        {status(pins)}
      </p>
      {pins.status === 'found' && (
        <ul className="place-pins-list">
          {pins.maps.map((map) => (
            <PinRow key={map.id} map={map} base={base} />
          ))}
        </ul>
      )}
    </section>
  );
}

function status(pins: Pins): string {
  if (pins.status === 'no-position') return t('minagator.pins.noPosition');
  if (pins.status === 'none') return t('minagator.pins.none', { metres: pins.radius });
  if (pins.wider) return t('minagator.pins.wider', { near: NEAR_M, far: pins.radius });
  const count = pins.maps.length;
  return t(count === 1 ? 'minagator.pins.count.one' : 'minagator.pins.count', { count, metres: pins.radius });
}

// The map opens in the app; creator, institution, licence and the post link stay visible on the row.
function PinRow({ map, base }: { map: ListItem; base: string }) {
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  return (
    <li className="place-pin">
      <a className="map-row" href={`#${base}/${map.id}`}>
        <img src={map.thumb} alt="" loading="lazy" width={96} height={96} />
        <span className="map-row-text">
          <span className="map-row-year">{yearText(map)}</span>
          <span className="map-row-title">{map.title}</span>
          <span className="place-pin-label">{t('minagator.pins.label')}</span>
        </span>
      </a>
      <p className="meta place-pin-facts">
        {t('item.credit', { creator: map.creator, institution: map.institution })}
        <br />
        {t('item.licence', { licence: map.licence })}
        <br />
        <a className="text-link" href={map.sourceUrl} target={newTab} rel="noreferrer">
          {t('minagator.pins.post')} <IconExternal />
        </a>
      </p>
    </li>
  );
}
