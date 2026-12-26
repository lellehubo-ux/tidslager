import { memo, useState } from 'react';
import { BILDARKIVET_PATH, cardSrc, cardSrcSet, decadeOfRow, hasPresets, presetSrc } from '../../bildarkiv/pictures';
import { t } from '../../i18n/t';
import type { PictureIndex, PictureRow } from '../../types';

/** "1 bild" or "26 051 bilder". */
export const pictureCount = (count: number): string =>
  count === 1 ? t('bildarkivet.count.one') : t('bildarkivet.count', { count: count.toLocaleString('sv') });

// The year shown large: `tid` verbatim, or the parsed year when `tid` is "-" (as Kartboken rows).
export function rowYear(row: PictureRow): string {
  if (row[2] !== '-') return row[2];
  return row[3] === null ? '' : String(row[3]);
}

const thumbOf = (row: PictureRow, index: PictureIndex): string =>
  /^https?:\/\//.test(row[9]) ? row[9] : `${index.thumbBase}${row[9]}`;

// One picture in the gallery: image first, year large, title, creator small (list cards carry only the creator,
// as Kartboken rows do; the picture's own view shows the full credit). A link to that view.
// The card is about 190 px wide (12rem from 40rem, half the screen on a phone).
const CARD_SIZES = '(min-width: 40rem) 12rem, 50vw';

export const PictureCard = memo(function PictureCard({ row, index }: { row: PictureRow; index: PictureIndex }) {
  const [broken, setBroken] = useState(false);
  // A rendition that fails falls back to the original once before the card says the picture is missing.
  const [plain, setPlain] = useState(false);
  const thumb = thumbOf(row, index);
  const sized = !plain && hasPresets(thumb);
  const onError = () => (sized ? setPlain(true) : setBroken(true));
  return (
    <li>
      <a className="picture-card" href={`#${BILDARKIVET_PATH}/${decadeOfRow(row)}/${row[0]}`}>
        <span className={`picture-card-image${broken ? ' is-broken' : ''}`}>
          {broken ? (
            <span className="picture-card-missing">{t('bildarkivet.imageMissing')}</span>
          ) : (
            <img src={sized ? presetSrc(thumb, 340) : cardSrc(thumb)} srcSet={sized ? cardSrcSet(thumb) : undefined}
              sizes={sized ? CARD_SIZES : undefined} alt="" loading="lazy" decoding="async" onError={onError} />
          )}
        </span>
        <span className="picture-card-year">{rowYear(row)}</span>
        <span className="picture-card-title">{row[1]}</span>
        <span className="picture-card-creator">{index.creators[row[6]]}</span>
      </a>
    </li>
  );
});

// A card-sized placeholder while a chapter's file is on its way, the same height as a card so nothing jumps.
export function CardSkeleton() {
  return (
    <li aria-hidden="true">
      <span className="picture-card is-skeleton">
        <span className="picture-card-image" />
        <span className="picture-card-year" />
        <span className="picture-card-title" />
        <span className="picture-card-creator" />
      </span>
    </li>
  );
}
