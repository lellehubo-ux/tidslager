import { useEffect, useState } from 'react';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { zoomUrl } from '../config';
import { t } from '../i18n/t';

interface Props {
  thumb: string;
  zoom?: string;
  alt: string;
  // Map view: pinch zoom plus visible buttons, so zooming never depends on a gesture (enkel rule).
  zoomable?: boolean;
}

type Phase = 'thumb' | 'zoom';

// Shows `bild` at once and swaps to the zoom image when it has loaded (SPEC §4).
// Only the zoom image uses crossOrigin="anonymous" (its host sends CORS headers, so the service worker caches real responses).
// Stockholmskällan thumbnails redirect (302) without CORS headers, so they must load without crossOrigin or the browser blocks them.
// A failed thumbnail shows a friendly text, never an empty box.
export function CatalogImage({ thumb, zoom, alt, zoomable = false }: Props) {
  const [phase, setPhase] = useState<Phase>('thumb');
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setPhase('thumb');
    setFailed(false);
    if (!zoom) return;
    // Preload the large image and swap only when it is ready; a failure keeps the thumbnail.
    const preload = new Image();
    preload.crossOrigin = 'anonymous';
    preload.onload = () => {
      setPhase('zoom');
      setFailed(false); // the zoom image loaded even though the thumbnail did not
    };
    preload.src = zoomUrl(zoom);
    return () => {
      preload.onload = null;
    };
  }, [thumb, zoom, attempt]);

  if (failed) {
    return (
      <div className="image-error" role="alert">
        <p>{t('image.error')}</p>
        <button type="button" className="action-button" onClick={() => setAttempt((n) => n + 1)}>
          {t('action.retry')}
        </button>
      </div>
    );
  }

  const src = phase === 'zoom' && zoom ? zoomUrl(zoom) : thumb;
  const image = (
    <img
      className="catalog-image"
      key={attempt}
      src={src}
      alt={alt}
      crossOrigin={phase === 'zoom' && zoom ? 'anonymous' : undefined}
      onError={() => {
        // If the zoom image breaks after swapping, fall back to the thumbnail before giving up.
        if (phase === 'zoom') setPhase('thumb');
        else setFailed(true);
      }}
    />
  );

  if (!zoomable) return image;
  return (
    // The wheel zooms only with Ctrl held. Chrome sends a trackpad pinch as Ctrl+wheel, so pinching still zooms,
    // while two-finger scrolling over the map scrolls the page. The buttons stay the main way to zoom.
    <TransformWrapper minScale={1} maxScale={8} doubleClick={{ mode: 'zoomIn' }} wheel={{ activationKeys: ['Control'] }}>
      {({ zoomIn, zoomOut, resetTransform }) => (
        <div className="zoom-view">
          <div className="zoom-controls">
            <button type="button" className="action-button" onClick={() => zoomIn()}>{t('zoom.in')}</button>
            <button type="button" className="action-button" onClick={() => zoomOut()}>{t('zoom.out')}</button>
            <button type="button" className="action-button" onClick={() => resetTransform()}>{t('zoom.reset')}</button>
          </div>
          <TransformComponent wrapperClass="zoom-frame" contentClass="zoom-content">{image}</TransformComponent>
          <p className="meta">{t('zoom.hint')}</p>
        </div>
      )}
    </TransformWrapper>
  );
}
