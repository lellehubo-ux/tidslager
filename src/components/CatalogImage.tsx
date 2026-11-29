import { useEffect, useState } from 'react';
import { zoomUrl } from '../config';
import { t } from '../i18n/t';

interface Props {
  thumb: string;
  zoom?: string;
  alt: string;
}

type Phase = 'thumb' | 'zoom';

// Shows `bild` at once and swaps to the zoom image when it has loaded (SPEC §4).
// Only the zoom image uses crossOrigin="anonymous" (its host sends CORS headers, so the service worker caches real responses).
// Stockholmskällan thumbnails redirect (302) without CORS headers, so they must load without crossOrigin or the browser blocks them.
// A failed thumbnail shows a friendly text, never an empty box.
export function CatalogImage({ thumb, zoom, alt }: Props) {
  const [phase, setPhase] = useState<Phase>('thumb');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setPhase('thumb');
    setFailed(false);
    if (!zoom) return;
    // Preload the large image and swap only when it is ready; a failure keeps the thumbnail.
    const preload = new Image();
    preload.crossOrigin = 'anonymous';
    preload.onload = () => setPhase('zoom');
    preload.src = zoomUrl(zoom);
    return () => {
      preload.onload = null;
    };
  }, [thumb, zoom]);

  if (failed) {
    return (
      <p className="image-error" role="status">
        {t('image.error')}
      </p>
    );
  }

  const src = phase === 'zoom' && zoom ? zoomUrl(zoom) : thumb;
  return (
    <img
      className="catalog-image"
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
}
