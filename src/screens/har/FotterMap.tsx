import { useEffect, useMemo, useRef } from 'react';
import type { ReactZoomPanPinchContentRef } from 'react-zoom-pan-pinch';
import { ItemFacts } from '../../components/ItemFacts';
import { PinnedMap, pinStyle } from '../../components/PinnedMap';
import { altText } from '../../components/altText';
import { IconLocate } from '../../components/icons';
import { MapCaption } from '../../components/MapCaption';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { placePin } from '../../georef/pin';
import { fitTransform, type GeoTransform } from '../../georef/transform';
import { useFollowPosition, type Following } from '../../har/useFollowPosition';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import { premium } from '../../profile/look';
import type { GeorefFile, ListItem } from '../../types';

// One georeferenced map with the user's pin. The transform is fitted here from the control points,
// so the accuracy shown is always computed from the same points the pin uses.
export function FotterMap({ item }: { item: ListItem }) {
  const { state, retry } = useJson<GeorefFile>(`georef/${item.id}.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(file) => <Fitted item={item} file={file} />}
    </LoadState>
  );
}

function Fitted({ item, file }: { item: ListItem; file: GeorefFile }) {
  // A broken point file shows a text instead of a blank screen (georefData.test.ts guards committed files).
  const transform = useMemo(() => {
    try {
      return fitTransform(file.points, { method: file.method ?? 'auto' });
    } catch (error) {
      console.error('Georef fit failed', (error as Error).name);
      return null;
    }
  }, [file]);
  return transform ? <PinScreen item={item} file={file} transform={transform} /> : <p>{t('fotter.badFile')}</p>;
}

function PinScreen({ item, file, transform }: { item: ListItem; file: GeorefFile; transform: GeoTransform }) {
  const canLocate = profile.features.geolocation && 'geolocation' in navigator;
  const { following, start, stop } = useFollowPosition();
  const zoomRef = useRef<ReactZoomPanPinchContentRef | null>(null);
  const pinRef = useRef<HTMLSpanElement | null>(null);

  const pin =
    following.step === 'found'
      ? placePin(transform, file.image, { lat: following.lat, lon: following.lon }, following.accuracyM)
      : null;

  // Bring the pin into view once, when it first appears; after that the user pans freely.
  const shownPin = pin?.inside === true;
  useEffect(() => {
    if (shownPin && pinRef.current) void zoomRef.current?.zoomToElement(pinRef.current, 3, 400);
  }, [shownPin]);

  if (!item.zoom) return <p>{t('fotter.notFound')}</p>;
  const { width, height } = file.image;
  const map = (
    <PinnedMap
      zoom={item.zoom}
      width={width}
      height={height}
      alt={altText(item)}
      wrapperRef={zoomRef}
      caption={<MapCaption items={[item]} />}
      // Premium look: the main action floats on the map, within reach of the thumb, also in full screen.
      actions={premium && canLocate ? <FollowButton following={following} start={start} stop={stop} floating /> : undefined}
    >
      {pin?.inside && (
        <>
          <span className="pin-ring" style={pinStyle(pin.px, pin.py, width, height, pin.radiusPx)} />
          <span ref={pinRef} className="pin" role="img" aria-label={t('fotter.pin')} style={pinStyle(pin.px, pin.py, width, height)} />
        </>
      )}
    </PinnedMap>
  );
  const status = <FollowStatus following={following} pin={pin} />;
  const sources = (
    <>
      <p className="meta">
        {t('fotter.method', { count: transform.pointCount, metres: Math.round(transform.rmsM) })}
        <br />
        {t('fotter.attribution.before')}
        <a
          className="text-link"
          href="https://www.openstreetmap.org/copyright"
          target={profile.features.externalLinksInNewTab ? '_blank' : undefined}
          rel="noreferrer"
        >
          {t('har.attribution.link')}
        </a>
        {t('har.attribution.after')}
      </p>
      <ItemFacts item={item} />
    </>
  );

  if (premium) {
    // Map first: the title, then the map with the button on it, the status right under it.
    return (
      <article className="map-detail">
        <div className="map-detail-map">
          <h2>{item.title}</h2>
          {map}
          {canLocate ? <div className="har-position">{status}</div> : <p>{t('fotter.noGeolocation')}</p>}
        </div>
        <div className="map-detail-text">{sources}</div>
      </article>
    );
  }
  return (
    <article>
      <h2>{item.title}</h2>
      {canLocate ? (
        <section className="har-position">
          <FollowButton following={following} start={start} stop={stop} />
          {status}
        </section>
      ) : (
        <p>{t('fotter.noGeolocation')}</p>
      )}
      {map}
      {sources}
    </article>
  );
}

interface FollowProps {
  following: Following;
  start: () => void;
  stop: () => void;
  floating?: boolean;
}

function FollowButton({ following, start, stop, floating = false }: FollowProps) {
  const active = following.step === 'locating' || following.step === 'found';
  return (
    <button type="button" className={`action-button is-primary${floating ? ' is-floating' : ''}`} onClick={active ? stop : start}>
      {floating && <IconLocate />}
      {active ? t('fotter.stop') : t('fotter.follow')}
    </button>
  );
}

function FollowStatus({ following, pin }: { following: Following; pin: ReturnType<typeof placePin> | null }) {
  return (
    <p role="status" className="har-status">
      {following.step === 'locating' && t('fotter.locating')}
      {pin && (pin.inside ? t('fotter.here', { metres: pin.metres }) : t('fotter.outside'))}
      {following.step === 'error' && t(following.message)}
    </p>
  );
}
