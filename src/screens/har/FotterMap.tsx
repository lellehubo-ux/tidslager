import { useEffect, useMemo, useRef } from 'react';
import type { ReactZoomPanPinchContentRef } from 'react-zoom-pan-pinch';
import { ItemFacts } from '../../components/ItemFacts';
import { PinnedMap, pinStyle } from '../../components/PinnedMap';
import { altText } from '../../components/altText';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { placePin } from '../../georef/pin';
import { fitTransform, type GeoTransform } from '../../georef/transform';
import { useFollowPosition, type Following } from '../../har/useFollowPosition';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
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
  return (
    <article>
      <h2>{item.title}</h2>
      {canLocate ? (
        <FollowControls following={following} start={start} stop={stop} pin={pin} />
      ) : (
        <p>{t('fotter.noGeolocation')}</p>
      )}
      <PinnedMap zoom={item.zoom} width={file.image.width} height={file.image.height} alt={altText(item)} wrapperRef={zoomRef}>
        {pin?.inside && (
          <>
            <span className="pin-ring" style={pinStyle(pin.px, pin.py, file.image.width, file.image.height, pin.radiusPx)} />
            <span
              ref={pinRef}
              className="pin"
              role="img"
              aria-label={t('fotter.pin')}
              style={pinStyle(pin.px, pin.py, file.image.width, file.image.height)}
            />
          </>
        )}
      </PinnedMap>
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
    </article>
  );
}

interface ControlsProps {
  following: Following;
  start: () => void;
  stop: () => void;
  pin: ReturnType<typeof placePin> | null;
}

function FollowControls({ following, start, stop, pin }: ControlsProps) {
  const active = following.step === 'locating' || following.step === 'found';
  return (
    <section className="har-position">
      <button type="button" className="action-button" onClick={active ? stop : start}>
        {active ? t('fotter.stop') : t('fotter.follow')}
      </button>
      <p role="status" className="har-status">
        {following.step === 'locating' && t('fotter.locating')}
        {pin && (pin.inside ? t('fotter.here', { metres: pin.metres }) : t('fotter.outside'))}
        {following.step === 'error' && t(following.message)}
      </p>
    </section>
  );
}
