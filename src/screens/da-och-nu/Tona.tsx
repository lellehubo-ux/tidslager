import { BranchEmpty } from '../../components/BranchEmpty';
import { useCallback, useMemo } from 'react';
import { yearText } from '../../arkivet/maps';
import { LoadState } from '../../data/LoadState';
import { useJson, useJsonMany } from '../../data/useJson';
import { fitAll, mapPairs, pairSegment, type MapPair } from '../../georef/pairs';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import type { GeorefFile, GeorefIndexEntry, ListItem } from '../../types';
import { TonaView } from './TonaView';

export const TONA_PATH = '/da-och-nu/tona';

// Tona mellan åren (step 9): every pair of georeferenced maps that cover the same ground. tona/<baseId>-<overlayId>.
export function Tona({ rest }: { rest: string[] }) {
  const index = useJson<GeorefIndexEntry[]>('georef/index.json');
  const maps = useJson<ListItem[]>('kartor.json');
  return (
    <LoadState state={index.state} retry={index.retry}>
      {(entries) => (
        <LoadState state={maps.state} retry={maps.retry}>
          {(all) => <Pairs entries={entries} all={all} segment={rest[0]} />}
        </LoadState>
      )}
    </LoadState>
  );
}

function Pairs({ entries, all, segment }: { entries: GeorefIndexEntry[]; all: ListItem[]; segment?: string }) {
  const files = useJsonMany<GeorefFile>(entries.map((e) => `georef/${e.mapId}.json`));
  return (
    <LoadState state={files.state} retry={files.retry}>
      {(loaded) => <PairsBody loaded={loaded} all={all} segment={segment} />}
    </LoadState>
  );
}

function PairsBody({ loaded, all, segment }: { loaded: GeorefFile[]; all: ListItem[]; segment?: string }) {
  const item = useCallback((id: number) => all.find((m) => m.id === id), [all]);
  // Fitting every map is the heavy part; it runs again only when the loaded files change.
  // Two maps from the same year show no change over time, so they are not offered as a pair.
  const pairs = useMemo(
    () => mapPairs(fitAll(loaded)).filter((p) => item(p.base.file.mapId)?.year.from !== item(p.overlay.file.mapId)?.year.from),
    [loaded, item],
  );
  if (!segment) return <PairList pairs={pairs} item={item} />;
  const pair = pairs.find((p) => pairSegment(p) === segment);
  const baseItem = pair && item(pair.base.file.mapId);
  const overlayItem = pair && item(pair.overlay.file.mapId);
  if (!pair || !baseItem || !overlayItem) return <p>{t('tona.notFound')}</p>;
  return <TonaView pair={pair} baseItem={baseItem} overlayItem={overlayItem} />;
}

function PairList({ pairs, item }: { pairs: MapPair[]; item: (id: number) => ListItem | undefined }) {
  useRestoreScroll(TONA_PATH.slice(1));
  return (
    <section>
      <p>{t('tona.intro')}</p>
      {pairs.length === 0 ? (
        <BranchEmpty branch="tona" />
      ) : (
        <>
          <h2>{t('tona.choose')}</h2>
          <ul className="map-list">
            {pairs.map((pair) => {
              const [older, newer] = byYear(item(pair.base.file.mapId), item(pair.overlay.file.mapId));
              if (!older || !newer) return null;
              return (
                <li key={pairSegment(pair)}>
                  <a className="map-row" href={`#${TONA_PATH}/${pairSegment(pair)}`}>
                    <img src={newer.thumb} alt="" loading="lazy" width={96} height={96} />
                    <span className="map-row-text">
                      <span className="map-row-year">{t('tona.pair', { a: yearText(older), b: yearText(newer) })}</span>
                      <span className="map-row-title">{older.title}</span>
                      <span className="map-row-title">{newer.title}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

function byYear(a?: ListItem, b?: ListItem): [ListItem | undefined, ListItem | undefined] {
  if (!a || !b) return [a, b];
  return (a.year.from ?? 0) <= (b.year.from ?? 0) ? [a, b] : [b, a];
}
