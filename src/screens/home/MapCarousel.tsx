import { useMemo, useRef } from 'react';
import { yearText } from '../../arkivet/maps';
import { IconChevron, IconChevronLeft } from '../../components/icons';
import { useCatalogMaps } from '../../content/useCatalogMap';
import { t } from '../../i18n/t';
import { Shelf } from './Shelf';
import { pickCenturySpread } from './homeShelves';

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// "Ur kartboken": ten maps across the centuries in a sideways row (DESIGN-V2 §3.3). Like MapRow, a card shows the
// creator; the map's own page shows every credit.
export function MapCarousel({ base }: { base: string }) {
  const maps = useCatalogMaps();
  const picked = useMemo(() => pickCenturySpread(maps, 10), [maps]);
  const row = useRef<HTMLUListElement | null>(null);
  if (picked.length === 0) return null;

  const step = (dir: 1 | -1) => {
    const el = row.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: reduced() ? 'auto' : 'smooth' });
  };
  const tools = (
    <span className="carousel-tools">
      <button type="button" className="icon-button is-round" onClick={() => step(-1)} aria-label={t('home.archive.prev')}><IconChevronLeft /></button>
      <button type="button" className="icon-button is-round" onClick={() => step(1)} aria-label={t('home.archive.next')}><IconChevron /></button>
    </span>
  );

  return (
    <Shelf id="archive" mode="arkivet" title={t('home.archive.title')} tools={tools}
      all={{ href: `#${base}`, label: t('home.archive.all', { count: maps.length }) }}>
      <ul className="carousel" ref={row}>
        {picked.map((map) => (
          <li key={map.id}>
            <a className="carousel-card" href={`#${base}/${map.id}`}>
              <span className="carousel-image"><img src={map.thumb} alt="" loading="lazy" /></span>
              <span className="carousel-year">{yearText(map)}</span>
              <span className="carousel-title">{map.title}</span>
              <span className="carousel-creator meta">{map.creator}</span>
            </a>
          </li>
        ))}
      </ul>
    </Shelf>
  );
}
