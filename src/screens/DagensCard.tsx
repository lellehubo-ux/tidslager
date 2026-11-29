import { useEffect, useState } from 'react';
import { altText } from '../components/altText';
import { CatalogImage } from '../components/CatalogImage';
import { dailyStories } from '../content/dagens';
import { pickStory } from '../content/pickStory';
import { t } from '../i18n/t';
import { profile } from '../profile';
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
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setState({ status: 'loading' });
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
  }, [attempt]);

  return (
    <section className="dagens" aria-labelledby="dagens-heading">
      <h2 id="dagens-heading">{t('home.dagens.heading')}</h2>
      {state.status === 'loading' && <p role="status">{t('home.dagens.loading')}</p>}
      {state.status === 'empty' && <p>{t('home.dagens.empty')}</p>}
      {state.status === 'error' && (
        <div role="alert">
          <p>{t('home.dagens.error')}</p>
          <button type="button" className="action-button" onClick={() => setAttempt((n) => n + 1)}>
            {t('action.retry')}
          </button>
        </div>
      )}
      {state.status === 'ready' && <DagensBody story={state.story} item={state.item} />}
    </section>
  );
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
