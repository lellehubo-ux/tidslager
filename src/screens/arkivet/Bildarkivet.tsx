import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FIRST_CARDS, recallGallery, rememberGallery, shownIn, STEP_CARDS, type GalleryState } from '../../bildarkiv/galleryMemory';
import {
  BILDARKIVET_PATH, EARLY_BEFORE, EARLY_CHAPTER, UNKNOWN_DECADE, areaBitOf, chapterCount, chaptersOf, queryWords,
  searchChapters,
} from '../../bildarkiv/pictures';
import { useDecadeRows } from '../../bildarkiv/useDecadeRows';
import { EmptyState } from '../../components/EmptyState';
import { IconCloudOff } from '../../components/icons';
import { LoadState } from '../../data/LoadState';
import { useJson } from '../../data/useJson';
import { t, tOr } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { profile } from '../../profile';
import type { PictureIndex } from '../../types';
import { DecadeStrip } from './DecadeStrip';
import { pictureCount } from './PictureCard';
import { PictureChapter } from './PictureChapter';
import { PictureDetail } from './PictureDetail';
import '../../theme/premium/bildarkiv.css';

const MEMORY_KEY = BILDARKIVET_PATH.slice(1);

// Bildarkivet: every picture in the catalogue, oldest first, a chapter per decade (SPEC §3, BESLUT 2026-12-25).
// bildarkivet/<decade>/<id> opens one picture.
export function Bildarkivet({ rest }: { rest: string[] }) {
  const { state, retry } = useJson<PictureIndex>('bilder/index.json');
  const [decade, id] = rest;
  return (
    <LoadState state={state} retry={retry}>
      {(index) => (decade && id ? <PictureDetail index={index} decade={decade} id={Number(id)} /> : <Gallery index={index} />)}
    </LoadState>
  );
}

function chapterLabel(key: string): string {
  if (key === EARLY_CHAPTER) return t('bildarkivet.early', { year: EARLY_BEFORE });
  if (key === UNKNOWN_DECADE) return t('tidslinje.decade.unknown');
  return t('tidslinje.decade', { decade: key });
}

const shortLabel = (key: string): string =>
  key === EARLY_CHAPTER ? t('bildarkivet.earlyShort', { year: EARLY_BEFORE }) : key === UNKNOWN_DECADE ? t('bildarkivet.unknownShort') : key;

function Gallery({ index }: { index: PictureIndex }) {
  const [state, setState] = useState<GalleryState>(() => recallGallery(MEMORY_KEY));
  const update = useCallback((next: GalleryState) => {
    rememberGallery(MEMORY_KEY, next);
    setState(next);
  }, []);
  const onMore = useCallback((chapter: string) => {
    setState((current) => {
      const next = { ...current, shown: { ...current.shown, [chapter]: (current.shown[chapter] ?? FIRST_CARDS) + STEP_CARDS } };
      rememberGallery(MEMORY_KEY, next);
      return next;
    });
  }, []);
  useRestoreScroll(MEMORY_KEY);

  const query = useDeferredValue(state.query);
  const words = useMemo(() => queryWords(query), [query]);
  const areaBit = areaBitOf(index, state.area);
  const chapters = useMemo(() => chaptersOf(index), [index]);
  const all = useDecadeRows(index.decades, words.length > 0);
  const found = useMemo(() => (words.length > 0 && all.rows ? searchChapters(chapters, all.rows, areaBit, words) : undefined), [
    words, all.rows, chapters, areaBit,
  ]);

  const searching = words.length > 0 && !found;
  const listed = chapters
    .map((chapter) => ({ chapter, count: found ? (found.get(chapter.key)?.length ?? 0) : chapterCount(chapter, areaBit) }))
    .filter(({ count }) => count > 0);
  const total = listed.reduce((sum, { count }) => sum + count, 0);
  const reset = () => update({ area: null, query: '', shown: {} });

  return (
    <div className="bildarkiv">
      <p>{t('bildarkivet.intro', { count: index.total.toLocaleString('sv') })}</p>
      <label className="picture-search">
        <span className="visually-hidden">{t('bildarkivet.search')}</span>
        <input type="search" value={state.query} placeholder={t('bildarkivet.search')} enterKeyHint="search"
          onChange={(event) => update({ ...state, query: event.target.value, shown: {} })} />
      </label>
      <div role="group" aria-label={t('bildarkivet.filter')} className="filter-chips">
        <button type="button" className="chip" aria-pressed={state.area === null} onClick={() => update({ ...state, area: null, shown: {} })}>
          {t('kartboken.filter.all')}
        </button>
        {profile.defaultAreas.filter((id) => index.areas.includes(id)).map((id) => (
          <button key={id} type="button" className="chip" aria-pressed={state.area === id}
            onClick={() => update({ ...state, area: id, shown: {} })}>
            {tOr(`area.${id}`, id)}
          </button>
        ))}
      </div>
      <p className="meta" role="status">
        {searching
          ? t('bildarkivet.searching', { loaded: all.loaded, total: all.total })
          : pictureCount(total)}
      </p>
      {words.length > 0 && all.failed ? (
        <EmptyState icon={<IconCloudOff />} title={t('empty.error.title')} text={t('empty.error.text')}
          action={{ onClick: all.retry, label: t('action.retry') }} primary />
      ) : searching ? (
        <div className="skeleton" aria-hidden="true" />
      ) : listed.length === 0 ? (
        <EmptyState title={t('bildarkivet.empty.title')} text={t('bildarkivet.empty.text')}
          action={{ onClick: reset, label: t('empty.showAll') }} primary />
      ) : (
        <>
          <DecadeStrip entries={listed.map(({ chapter }) => ({ key: chapter.key, short: shortLabel(chapter.key), label: chapterLabel(chapter.key) }))} />
          {listed.map(({ chapter, count }) => (
            <PictureChapter key={chapter.key} chapter={chapter} label={chapterLabel(chapter.key)} index={index} count={count}
              shown={shownIn(state.shown, chapter.key, count)} areaBit={areaBit} found={found?.get(chapter.key)} onMore={onMore} />
          ))}
        </>
      )}
    </div>
  );
}
