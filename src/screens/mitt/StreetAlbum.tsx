import { useState } from 'react';
import { PagedRows } from '../../components/PagedRows';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t } from '../../i18n/t';
import { recalled, remember } from '../../nav/screenMemory';
import { ROWS_PER_STEP, rowsToShow } from '../../tidslinje/timeline';
import type { StreetList } from '../../types';

interface Props {
  slug: string;
  // Route of the screen that shows the album; items open below it.
  base: string;
  // Decoded route key of that screen, for rows and scroll on the way back (see screenMemory).
  memoryKey: string;
  heading?: boolean;
}

// Pictures and maps that name the street, oldest first, ROWS_PER_STEP at a time (as the timeline).
// The screen that shows the album restores the scroll position.
export function StreetAlbum({ slug, base, memoryKey, heading = false }: Props) {
  const { state, retry } = useJson<StreetList>(`gator/${slug}.json`);
  return (
    <LoadState state={state} retry={retry}>
      {(list) => <AlbumBody list={list} base={base} memoryKey={memoryKey} heading={heading} />}
    </LoadState>
  );
}

function AlbumBody({ list, base, memoryKey, heading }: { list: StreetList } & Omit<Props, 'slug'>) {
  // Street files are not split today; if one ever is, the total is unknown until the last page is read.
  const total = list.pages?.length ? undefined : list.items.length;
  const [rows, setRows] = useState(() => rowsToShow(recalled(memoryKey).rows, total ?? Infinity));
  const showMore = () => {
    const next = rowsToShow(rows + ROWS_PER_STEP, total ?? Infinity);
    remember(memoryKey, { rows: next });
    setRows(next);
  };

  return (
    <>
      {heading && <h2>{t('album.heading', { street: list.name })}</h2>}
      {list.items.length === 0 ? (
        <p>{t('album.empty')}</p>
      ) : (
        <>
          <p className="meta">{total === undefined ? null : t('tidslinje.count', { count: total })}</p>
          <PagedRows dir="gator" files={[`${list.slug}.json`]} limit={rows} base={base} />
          {(total === undefined || rows < total) && (
            <button type="button" className="action-button" onClick={showMore}>
              {total === undefined ? t('album.more') : t('tidslinje.more', { count: total - rows })}
            </button>
          )}
        </>
      )}
    </>
  );
}
