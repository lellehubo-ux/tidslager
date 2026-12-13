import { useMemo } from 'react';
import { altText } from '../components/altText';
import { CatalogImage } from '../components/CatalogImage';
import { dailyStories } from '../content/dagens';
import { pickStory } from '../content/pickStory';
import { useJson } from '../data/useJson';
import { t } from '../i18n/t';
import { profile } from '../profile';
import type { DailyStory, MapDetail } from '../types';

// Dev builds also show unapproved drafts so Lelle can read them; production shows approved stories only.
const INCLUDE_DRAFTS = import.meta.env.DEV;

export function DagensCard() {
  const story = useMemo(() => pickStory(dailyStories, new Date(), INCLUDE_DRAFTS), []);
  return (
    <section className="dagens" aria-labelledby="dagens-heading">
      <h2 id="dagens-heading">{t('home.dagens.heading')}</h2>
      {story ? <DagensStory story={story} /> : <p>{t('home.dagens.empty')}</p>}
    </section>
  );
}

// Every story has its own detail file, data/dagens/<itemId>.json (build-data.mjs), whatever the post type.
function DagensStory({ story }: { story: DailyStory }) {
  const { state, retry } = useJson<MapDetail>(`dagens/${story.itemId}.json`);
  if (state.status === 'loading') return <p role="status">{t('home.dagens.loading')}</p>;
  if (state.status === 'error') {
    return (
      <div role="alert">
        <p>{t('home.dagens.error')}</p>
        <button type="button" className="action-button" onClick={retry}>
          {t('action.retry')}
        </button>
      </div>
    );
  }
  return <DagensBody story={story} item={state.data} />;
}

function DagensBody({ story, item }: { story: DailyStory; item: MapDetail }) {
  return (
    <article>
      <CatalogImage thumb={item.thumb} zoom={item.zoom} alt={altText(item)} />
      <h3>{item.title}</h3>
      <p className="meta">{item.year.label !== '-' ? item.year.label : item.madeAt}</p>
      <p>{story.text}</p>
      {!story.approved && <p className="draft-note">{t('home.dagens.draft')}</p>}
      <p className="meta">
        {t('item.credit', { creator: item.creator, institution: item.institution })}
        <br />
        {t('item.licence', { licence: item.licence })}
        <br />
        {t('item.source', { id: item.id })}
      </p>
      <a className="text-link" href={item.sourceUrl} target={profile.features.externalLinksInNewTab ? '_blank' : undefined}
        rel="noreferrer">
        {t('home.dagens.openSource')}
      </a>
    </article>
  );
}
