import { useMemo } from 'react';
import { mapsOf, splitMakers } from '../../arkivet/makers';
import { makerText } from '../../content/makerTexts';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import type { ListItem, MapMaker } from '../../types';
import { useRestoreScroll } from '../../nav/screenMemory';
import { MapRow } from './MapRow';

export const KARTMAKARNA_PATH = '/arkivet/kartmakarna';
const KARTMAKARNA_KEY = 'arkivet/kartmakarna';

const countText = (count: number): string => (count === 1 ? t('makers.count.one') : t('makers.count', { count }));
// Reserved route segment for the page with authorities and offices.
export const INSTITUTIONS_SEGMENT = 'kartverk';

// List of map makers: people with their own page, then the link to "Kartverk och kontor".
export function Kartmakarna() {
  const { state, retry } = useJson<MapMaker[]>('kartmakare.json');
  return (
    <LoadState state={state} retry={retry}>
      {(makers) => <MakerList makers={makers} />}
    </LoadState>
  );
}

function MakerList({ makers }: { makers: MapMaker[] }) {
  const { people, others } = useMemo(() => splitMakers(makers), [makers]);
  useRestoreScroll(KARTMAKARNA_KEY);
  return (
    <div>
      <p>{t('makers.intro')}</p>
      <ul className="mode-cards">
        {people.map((maker) => (
          <li key={maker.slug}>
            <a href={`#${KARTMAKARNA_PATH}/${maker.slug}`}>
              <span>
                {maker.name}
                <span className="meta">
                  {' '}
                  {maker.lived ? `${maker.lived}, ` : ''}
                  {countText(maker.mapIds.length)}
                </span>
              </span>
            </a>
          </li>
        ))}
        <li>
          <a href={`#${KARTMAKARNA_PATH}/${INSTITUTIONS_SEGMENT}`}>{t('makers.institutions.link')}</a>
        </li>
      </ul>
      {others.length > 0 && (
        <section className="more-makers" aria-labelledby="more-makers-heading">
          <h2 id="more-makers-heading">{t('makers.more.heading')}</h2>
          <p>{t('makers.more.intro')}</p>
          <ul>
            {others.map((maker) => (
              <li key={maker.slug}>
                {t('makers.more.row', {
                  name: maker.name,
                  count: countText(maker.mapIds.length),
                })}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

// One maker page: short curated text (when approved), then the maker's maps oldest first.
export function MakerPage({ slug }: { slug: string }) {
  const makers = useJson<MapMaker[]>('kartmakare.json');
  const list = useJson<ListItem[]>('kartor.json');
  return (
    <LoadState state={makers.state} retry={makers.retry}>
      {(all) => {
        const maker = all.find((m) => m.slug === slug && m.kind === 'person');
        if (!maker) return <p>{t('makers.notFound')}</p>;
        return (
          <LoadState state={list.state} retry={list.retry}>
            {(items) => <MakerBody maker={maker} items={items} />}
          </LoadState>
        );
      }}
    </LoadState>
  );
}

function MakerBody({ maker, items }: { maker: MapMaker; items: ListItem[] }) {
  const text = makerText(maker.slug);
  const maps = useMemo(() => mapsOf(maker, items), [maker, items]);
  const base = `${KARTMAKARNA_PATH}/${maker.slug}`;
  useRestoreScroll(`arkivet/kartmakarna/${maker.slug}`);
  return (
    <article>
      <h2>{maker.name}</h2>
      {maker.lived && <p className="meta">{t('makers.lived', { years: maker.lived })}</p>}
      {text && (
        <>
          <p>{text.text}</p>
          {!text.approved && <p className="draft-note">{t('maker.draft')}</p>}
        </>
      )}
      <h3>{t('makers.maps.heading')}</h3>
      <p className="meta">{countText(maps.length)}</p>
      <ul className="map-list">
        {maps.map((item) => (
          <MapRow key={item.id} item={item} base={base} />
        ))}
      </ul>
    </article>
  );
}

// "Kartverk och kontor": one section per authority with its maps, no own pages (SPEC §3).
export function Institutions() {
  const makers = useJson<MapMaker[]>('kartmakare.json');
  const list = useJson<ListItem[]>('kartor.json');
  return (
    <LoadState state={makers.state} retry={makers.retry}>
      {(all) => (
        <LoadState state={list.state} retry={list.retry}>
          {(items) => <InstitutionList makers={all} items={items} />}
        </LoadState>
      )}
    </LoadState>
  );
}

function InstitutionList({ makers, items }: { makers: MapMaker[]; items: ListItem[] }) {
  const { institutions } = useMemo(() => splitMakers(makers), [makers]);
  useRestoreScroll(`arkivet/kartmakarna/${INSTITUTIONS_SEGMENT}`);
  return (
    <div>
      <p>{t('makers.institutions.intro')}</p>
      {institutions.map((maker) => (
        <section key={maker.slug} className="institution">
          <h2>{maker.name}</h2>
          <p className="meta">{countText(maker.mapIds.length)}</p>
          <ul className="map-list compact">
            {mapsOf(maker, items).map((item) => (
              <MapRow key={item.id} item={item} base={`${KARTMAKARNA_PATH}/${INSTITUTIONS_SEGMENT}`} compact />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
