import { useMemo } from 'react';
import { BILDARKIVET_PATH, toListItem } from '../../bildarkiv/pictures';
import { useDecadeRows } from '../../bildarkiv/useDecadeRows';
import { EmptyState } from '../../components/EmptyState';
import { IconCloudOff } from '../../components/icons';
import { ItemView } from '../../components/ItemLookup';
import { ItemSeries } from '../../components/ItemStepper';
import { warmImage } from '../../components/ListItemSeries';
import { t } from '../../i18n/t';
import type { PictureIndex, PictureRow } from '../../types';

// One picture opened from Bildarkivet: found in its decade's files (already in memory from the gallery) and shown
// in the shared item view with the full credit, Spara, Dela and the link to the post (hard rules 1 and 2).
export function PictureDetail({ index, decade, id }: { index: PictureIndex; decade: string; id: number }) {
  const entries = useMemo(() => index.decades.filter((entry) => entry.decade === decade), [index, decade]);
  const { rows, failed, retry } = useDecadeRows(entries, entries.length > 0);
  if (entries.length === 0) return <NotFound />;
  if (failed) {
    return (
      <div role="alert">
        <EmptyState icon={<IconCloudOff />} title={t('empty.error.title')} text={t('empty.error.text')}
          action={{ onClick: retry, label: t('action.retry') }} primary />
      </div>
    );
  }
  if (!rows) {
    return (
      <div className="skeleton" role="status">
        <span className="visually-hidden">{t('data.loading')}</span>
      </div>
    );
  }
  const series = rows.get(decade) ?? [];
  const row = series.find((candidate) => candidate[0] === id);
  return row ? <Stepping index={index} decade={decade} series={series} id={id} row={row} /> : <NotFound />;
}

// Föregående and Nästa step through the decade in the gallery's order. The area filter and the search live only in
// the gallery's memory, not in the route, so the steps cover the whole decade.
function Stepping({ index, decade, series, id, row }: {
  index: PictureIndex;
  decade: string;
  series: PictureRow[];
  id: number;
  row: PictureRow;
}) {
  const ids = useMemo(() => series.map((candidate) => candidate[0]), [series]);
  const preload = (to: number) => {
    const neighbour = series.find((candidate) => candidate[0] === to);
    if (neighbour) warmImage(toListItem(neighbour, index).thumb);
  };
  return (
    <ItemSeries ids={ids} current={id} hrefFor={(to) => `${BILDARKIVET_PATH}/${decade}/${to}`} preload={preload}>
      <ItemView item={toListItem(row, index)} />
    </ItemSeries>
  );
}

function NotFound() {
  return (
    <EmptyState title={t('bildarkivet.notFound.title')} text={t('bildarkivet.notFound.text')}
      action={{ href: `#${BILDARKIVET_PATH}`, label: t('bildarkivet.toGallery') }} primary />
  );
}
