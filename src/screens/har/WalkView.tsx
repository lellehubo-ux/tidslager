import { useMemo } from 'react';
import { DetailCard } from '../../components/DetailCard';
import { ItemFacts } from '../../components/ItemFacts';
import { PinnedMap, pinStyle } from '../../components/PinnedMap';
import { altText } from '../../components/altText';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { placePin } from '../../georef/pin';
import { fitTransform, type GeoTransform } from '../../georef/transform';
import { distanceM } from '../../har/nearby';
import { useFollowPosition } from '../../har/useFollowPosition';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import type { GeorefFile, MapDetail, Walk } from '../../types';

// One walk: its map with numbered stops (and your own position if you ask), then each stop with picture and text.
export function WalkView({ walk }: { walk: Walk }) {
  const georef = useJson<GeorefFile>(`georef/${walk.mapId}.json`);
  const map = useJson<MapDetail>(`kartor/${walk.mapId}.json`);
  return (
    <LoadState state={georef.state} retry={georef.retry}>
      {(file) => (
        <LoadState state={map.state} retry={map.retry}>
          {(item) => <Walking walk={walk} file={file} item={item} />}
        </LoadState>
      )}
    </LoadState>
  );
}

/** Walking distance along the stops in order, straight lines between them, in km with one decimal. */
function lengthKm(walk: Walk, transform: GeoTransform | null): number | null {
  if (!transform) return null;
  const points = walk.stops.map((s) => transform.toLatLon({ px: s.px, py: s.py }));
  if (points.some((p) => p === null)) return null;
  let metres = 0;
  for (let i = 1; i < points.length; i++) metres += distanceM(points[i - 1]!, points[i]!);
  return Math.round(metres / 100) / 10;
}

function Walking({ walk, file, item }: { walk: Walk; file: GeorefFile; item: MapDetail }) {
  const transform = useMemo(() => {
    try {
      return fitTransform(file.points, { method: file.method ?? 'auto' });
    } catch {
      return null;
    }
  }, [file]);
  const { following, start, stop } = useFollowPosition();
  const canLocate = profile.features.geolocation && 'geolocation' in navigator && transform !== null;
  const pin =
    transform && following.step === 'found'
      ? placePin(transform, file.image, following, following.accuracyM)
      : null;
  const km = lengthKm(walk, transform);
  const { width, height } = file.image;
  const active = following.step === 'locating' || following.step === 'found';

  if (!item.zoom) return <p>{t('walk.noMapImage')}</p>;
  return (
    <article>
      <h2>{walk.title}</h2>
      {!walk.approved && <p className="draft-note">{t('home.dagens.draft')}</p>}
      <p className="meta">
        {km !== null ? t('walk.length', { km: String(km).replace('.', ','), count: walk.stops.length }) : t('walk.stops', { count: walk.stops.length })}
      </p>
      {canLocate && (
        <div className="har-position">
          <button type="button" className="action-button" onClick={active ? stop : start}>
            {active ? t('fotter.stop') : t('fotter.follow')}
          </button>
          <p role="status" className="har-status">
            {following.step === 'locating' && t('fotter.locating')}
            {pin && (pin.inside ? t('fotter.here', { metres: pin.metres }) : t('fotter.outside'))}
            {following.step === 'error' && t(following.message)}
          </p>
        </div>
      )}
      <PinnedMap zoom={item.zoom} width={width} height={height} alt={altText(item)}>
        {walk.stops.map((s, i) => (
          <span key={s.name} className="walk-stop" style={pinStyle(s.px, s.py, width, height)} aria-hidden="true">
            {i + 1}
          </span>
        ))}
        {pin?.inside && (
          <>
            <span className="pin-ring" style={pinStyle(pin.px, pin.py, width, height, pin.radiusPx)} />
            <span className="pin" role="img" aria-label={t('fotter.pin')} style={pinStyle(pin.px, pin.py, width, height)} />
          </>
        )}
      </PinnedMap>
      <ol className="walk-list">
        {walk.stops.map((s) => (
          <li key={s.name}>
            <h3>{s.name}</h3>
            <p className="description">{s.text}</p>
            <DetailCard id={s.itemId} heading={false} />
          </li>
        ))}
      </ol>
      <h2>{t('walk.map')}</h2>
      <ItemFacts item={item} />
    </article>
  );
}
