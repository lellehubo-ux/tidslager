import { useCallback, useMemo, useRef, useState } from 'react';
import type { ReactZoomPanPinchContentRef } from 'react-zoom-pan-pinch';
import { DetailCard } from '../../components/DetailCard';
import { ItemFacts } from '../../components/ItemFacts';
import { PinnedMap, pinStyle } from '../../components/PinnedMap';
import { altText } from '../../components/altText';
import { MapCaption } from '../../components/MapCaption';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { placePin } from '../../georef/pin';
import { fitTransform, type GeoTransform } from '../../georef/transform';
import { useFollowPosition } from '../../har/useFollowPosition';
import { nearestStop, walkLengthKm } from '../../har/walk';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import { premium } from '../../profile/look';
import type { GeorefFile, MapDetail, Walk } from '../../types';
import '../../theme/walk-share.css';
import { WalkStopSheet } from './WalkStopSheet';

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

/** Walking distance along the stops in order (straight lines), or null when the map is not fitted. */
function lengthKm(walk: Walk, transform: GeoTransform | null): number | null {
  if (!transform) return null;
  return walkLengthKm(walk.stops.map((s) => transform.toLatLon({ px: s.px, py: s.py })));
}

// A tap this close to a stop number on screen (in CSS px) counts as a tap on it; the number is about 26 px wide.
const STOP_TAP_RADIUS = 28;

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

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
  const zoomRef = useRef<ReactZoomPanPinchContentRef | null>(null);
  const stopRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const [selected, setSelected] = useState<number | null>(null);
  // The stop whose story is open in the sheet (premium look).
  const [open, setOpen] = useState<number | null>(null);
  const closeSheet = useCallback(() => setOpen(null), []);
  const markStop = (i: number) => {
    setSelected(i);
    cardRefs.current[i]?.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest', inline: 'center' });
  };
  // A stop card brings its number on the map into view and opens its story in a sheet (premium look).
  const showStop = (i: number) => {
    markStop(i);
    setOpen(i);
    const el = stopRefs.current[i];
    if (el) void zoomRef.current?.zoomToElement(el, 3, 400);
  };
  // A tap on a number on the map marks that stop. Premium look: its story opens in a sheet; plain look: the stop in
  // the list below scrolls into view.
  const onMapTap = (px: number, py: number, imagePxPerScreenPx: number) => {
    const i = nearestStop(walk.stops, px, py, STOP_TAP_RADIUS * imagePxPerScreenPx);
    if (i === null) return;
    markStop(i);
    if (premium) setOpen(i);
  };
  const count = walk.stops.length;

  if (!item.zoom) return <p>{t('walk.noMapImage')}</p>;
  return (
    <article>
      <h2>{walk.title}</h2>
      {!walk.approved && <p className="draft-note">{t('home.dagens.draft')}</p>}
      {premium ? (
        // Key figures, the length only when it can be computed from the fitted map.
        <p className="meta walk-figures">
          {km !== null ? t('walk.figures', { km: String(km).replace('.', ','), count }) : t('walk.stops', { count })}
        </p>
      ) : (
        <p className="meta">
          {km !== null ? t('walk.length', { km: String(km).replace('.', ','), count }) : t('walk.stops', { count })}
        </p>
      )}
      {canLocate && (
        <div className="har-position">
          <button type="button" className="action-button is-primary" onClick={active ? stop : start}>
            {active ? t('fotter.stop') : t('fotter.follow')}
          </button>
          <p role="status" className="har-status">
            {following.step === 'locating' && t('fotter.locating')}
            {pin && (pin.inside ? t('fotter.here', { metres: pin.metres }) : t('fotter.outside'))}
            {following.step === 'error' && t(following.message)}
          </p>
        </div>
      )}
      {/* The map and its stop cards stay together: one sticky column beside the stops on desktop (premium). */}
      <div className="walk-map">
        <PinnedMap zoom={item.zoom} width={width} height={height} alt={altText(item)} wrapperRef={zoomRef}
          caption={<MapCaption items={[item]} />} onImageTap={onMapTap}>
          {walk.stops.map((s, i) => (
            <span key={s.name} ref={(el) => { stopRefs.current[i] = el; }}
              className={selected === i ? 'walk-stop is-selected' : 'walk-stop'}
              style={pinStyle(s.px, s.py, width, height)} aria-hidden="true">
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
        {premium && (
          <ol className="stop-strip" aria-label={t('walk.stripLabel')}>
            {walk.stops.map((s, i) => (
              <li key={s.name}>
                <button type="button" ref={(el) => { cardRefs.current[i] = el; }}
                  className={selected === i ? 'stop-card is-selected' : 'stop-card'}
                  aria-current={selected === i ? 'true' : undefined} onClick={() => showStop(i)}>
                  <span className="stop-number">{i + 1}</span>
                  <span>{s.name}</span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
      {premium && <WalkStopSheet walk={walk} index={open} onClose={closeSheet} onGo={showStop} />}
      <ol className="walk-list">
        {walk.stops.map((s, i) => (
          <li key={s.name} ref={premium ? undefined : (el) => { cardRefs.current[i] = el; }}
            className={!premium && selected === i ? 'is-selected' : undefined}>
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
