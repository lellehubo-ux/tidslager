import { useEffect, useState } from 'react';
import { CatalogImage } from '../components/CatalogImage';
import { dailyStories } from '../content/dagens';
import { pickStory } from '../content/pickStory';
import { t } from '../i18n/t';
import type { DailyStory, MapDetail } from '../types';

type State =
  | { status: 'loading' }
  | { status: 'empty' }
  | { status: 'error' }
  | { status: 'ready'; story: DailyStory; item: MapDetail };

// Dev builds also show unapproved drafts so Lelle can read them; production shows approved stories only.
const INCLUDE_DRAFTS = import.meta.env.DEV;

export function DagensCard() {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    const story = pickStory(dailyStories, new Date(), INCLUDE_DRAFTS);
    if (!story) {
      setState({ status: 'empty' });
      return;
    }
    const load = async () => {
      try {
        const response = await fetch(`${import.meta.env.BASE_URL}data/kartor/${story.itemId}.json`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const item = (await response.json()) as MapDetail;
        setState({ status: 'ready', story, item });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Could not load the daily story item', error);
        setState({ status: 'error' });
      }
    };
    void load();
    return () => controller.abort();
  }, []);

  return (
    <section className="dagens" aria-labelledby="dagens-heading">
      <h2 id="dagens-heading">{t('home.dagens.heading')}</h2>
      {state.status === 'loading' && <p role="status">{t('home.dagens.loading')}</p>}
      {state.status === 'empty' && <p>{t('home.dagens.empty')}</p>}
      {state.status === 'error' && <p role="alert">{t('home.dagens.error')}</p>}
      {state.status === 'ready' && <DagensBody story={state.story} item={state.item} />}
    </section>
  );
}

function DagensBody({ story, item }: { story: DailyStory; item: MapDetail }) {
  return (
    <article>
      <CatalogImage thumb={item.thumb} alt={item.alt || item.title} />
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
      <a className="text-link" href={item.sourceUrl} target="_blank" rel="noreferrer">
        {t('home.dagens.openSource')}
      </a>
    </article>
  );
}
