import { useState } from 'react';
import { yearText } from '../../arkivet/maps';
import { ItemFacts } from '../../components/ItemFacts';
import { OverlayMap } from '../../components/OverlayMap';
import { altText } from '../../components/altText';
import { MapCaption } from '../../components/MapCaption';
import type { MapPair } from '../../georef/pairs';
import { t } from '../../i18n/t';
import { premium } from '../../profile/look';
import type { ListItem } from '../../types';

interface Props {
  pair: MapPair;
  baseItem: ListItem;
  overlayItem: ListItem;
}

// The fade itself. The slider runs from the older map on the left to the newer on the right,
// whichever of the two is drawn as the base.
export function TonaView({ pair, baseItem, overlayItem }: Props) {
  const overlayIsNewer = (overlayItem.year.from ?? 0) >= (baseItem.year.from ?? 0);
  const [older, newer] = overlayIsNewer ? [baseItem, overlayItem] : [overlayItem, baseItem];
  const [olderFit, newerFit] = overlayIsNewer ? [pair.base, pair.overlay] : [pair.overlay, pair.base];
  // 0 = older map only, 100 = newer map only.
  const [position, setPosition] = useState(50);
  const overlayOpacity = overlayIsNewer ? position / 100 : 1 - position / 100;
  if (!baseItem.zoom || !overlayItem.zoom) return <p>{t('tona.notFound')}</p>;

  const a = yearText(older);
  const b = yearText(newer);
  // Plain look: the slider above the map. Premium look: a panel on the map's lower edge, also in full screen.
  const fadeControl = (
    <div className="fade-control">
      <button type="button" className="action-button fade-year" onClick={() => setPosition(0)} aria-label={t('tona.only', { year: a })}>
        {a}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        value={position}
        onChange={(e) => setPosition(Number(e.target.value))}
        aria-label={t('tona.slider', { a, b })}
      />
      <button type="button" className="action-button fade-year" onClick={() => setPosition(100)} aria-label={t('tona.only', { year: b })}>
        {b}
      </button>
    </div>
  );
  return (
    <article>
      <h2>{t('tona.pair', { a, b })}</h2>
      {!premium && fadeControl}
      <OverlayMap
        base={{ zoom: baseItem.zoom, ...pair.base.file.image, alt: altText(baseItem) }}
        overlay={{ zoom: overlayItem.zoom, ...pair.overlay.file.image, alt: altText(overlayItem) }}
        matrix={pair.matrix}
        opacity={overlayOpacity}
        caption={<MapCaption items={[older, newer]} />}
        actions={premium ? fadeControl : undefined}
      />
      <p className="meta">
        {t('tona.accuracy', {
          a: Math.round(olderFit.transform.rmsM),
          yearA: a,
          b: Math.round(newerFit.transform.rmsM),
          yearB: b,
        })}
      </p>
      <h2>{t('tona.sources')}</h2>
      {[older, newer].map((item) => (
        <section key={item.id}>
          <h3>{item.title}</h3>
          <ItemFacts item={item} />
        </section>
      ))}
    </article>
  );
}
