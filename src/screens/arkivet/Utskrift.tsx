import { useEffect, useState } from 'react';
import { yearText } from '../../arkivet/maps';
import { altText } from '../../components/altText';
import { zoomUrl } from '../../config';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import type { MapDetail } from '../../types';
import { BranchPlaceholder } from '../BranchPlaceholder';
import { Kartboken } from './Kartboken';

export const UTSKRIFT_PATH = '/arkivet/utskrift';

type Paper = 'A4' | 'A3';

// Paper size in mm (portrait), page margin, and room kept for the source line under the map.
const PAPER_MM: Record<Paper, { w: number; h: number }> = { A4: { w: 210, h: 297 }, A3: { w: 297, h: 420 } };
const MARGIN_MM = 10;
const CAPTION_MM = 30;

// Utskrift: pick a map, then print its zoom image with the full source line on A4 or A3. utskrift/<mapId>.
// For a large print from the original file there is `npm run a3` (README).
export function Utskrift({ rest }: { rest: string[] }) {
  // The branch decides where Utskrift is listed; features.print decides whether printing is offered at all.
  if (!profile.features.print) return <BranchPlaceholder />;
  const [mapId] = rest;
  if (!mapId) return <Kartboken base={UTSKRIFT_PATH} intro="print.intro" />;
  return <PrintLoader id={mapId} />;
}

function PrintLoader({ id }: { id: string }) {
  const { state, retry } = useJson<MapDetail>(`kartor/${id}.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(item) => <PrintSheet item={item} />}
    </LoadState>
  );
}

function PrintSheet({ item }: { item: MapDetail }) {
  const [paper, setPaper] = useState<Paper>('A4');
  const [loaded, setLoaded] = useState(false);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const orientation = size && size.w > size.h ? 'landscape' : 'portrait';

  // @page cannot be set per element, so the chosen paper goes into a style tag that lives only on this screen.
  useEffect(() => {
    const style = document.createElement('style');
    const { w, h } = PAPER_MM[paper];
    const pageHeight = orientation === 'landscape' ? w : h;
    // vh does not mean the page height when printing, so the image's height limit is set in mm here too.
    style.textContent = `@page { size: ${paper} ${orientation}; margin: ${MARGIN_MM}mm; }
      @media print { .print-sheet img { max-height: ${pageHeight - 2 * MARGIN_MM - CAPTION_MM}mm; } }`;
    document.head.appendChild(style);
    return () => style.remove();
  }, [paper, orientation]);

  if (!item.zoom) return <p>{t('print.noImage')}</p>;
  return (
    <article>
      <div className="print-controls">
        <p>{t('print.choose')}</p>
        <div role="group" aria-label={t('print.paper')} className="filter-chips">
          {(['A4', 'A3'] as const).map((p) => (
            <button key={p} type="button" className="chip" aria-pressed={paper === p} onClick={() => setPaper(p)}>
              {p}
            </button>
          ))}
        </div>
        <button type="button" className="action-button" disabled={!loaded} onClick={() => window.print()}>
          {loaded ? t('print.button') : t('print.loading')}
        </button>
        <p className="meta">{t('print.hint')}</p>
      </div>
      <figure className="print-sheet">
        <img
          src={zoomUrl(item.zoom)}
          alt={altText(item)}
          crossOrigin="anonymous"
          onLoad={(e) => {
            setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight });
            setLoaded(true);
          }}
        />
        <figcaption>
          <strong>{item.title}</strong> ({yearText(item)})
          <br />
          {t('item.credit', { creator: item.creator, institution: item.institution })}
          <br />
          {t('item.objectId', { id: item.objectId })} · {t('item.licence', { licence: item.licence })}
          <br />
          {item.sourceUrl}
          <br />
          {t('print.from')}
        </figcaption>
      </figure>
    </article>
  );
}
