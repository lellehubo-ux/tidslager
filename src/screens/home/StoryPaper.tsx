import { ShareAction } from '../../components/ShareAction';
import { SourceStrip } from '../../components/SourceStrip';
import { useCatalogMaps } from '../../content/useCatalogMap';
import { t } from '../../i18n/t';
import { pathFor } from '../../nav/routes';
import { profile } from '../../profile';
import { SaveButton } from '../../saved/SaveButton';
import type { DailyStory, MapDetail } from '../../types';

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;

// Today's story on a sheet of paper that slides over the hero (DESIGN-V2 §3.2). The text is Lelle's approved
// story, shown unchanged; only the typography (drop cap) is the app's.
export function StoryPaper({ story, item, year }: { story: DailyStory; item: MapDetail; year?: string }) {
  const maps = useCatalogMaps();
  const kartboken = pathFor(profile, 'kartboken');
  const inKartboken = kartboken && maps.some((m) => m.id === item.id);
  return (
    <article className="story-paper" aria-labelledby="story-heading">
      <h2 id="story-heading" className="visually-hidden">{t('home.dagens.heading')}</h2>
      <div id="dagens-text" className="story-text">
        <p>{story.text}</p>
      </div>
      {!story.approved && <p className="draft-note">{t('home.dagens.draft')}</p>}
      <SourceStrip item={item} />
      <div className="action-row">
        {inKartboken && (
          <a className="action-button is-primary" href={`#${kartboken}/${item.id}`}>{t('home.dagens.openMap')}</a>
        )}
        <a className="action-button is-secondary" href={item.sourceUrl} target={newTab} rel="noreferrer">
          {t('source.link')} ↗
        </a>
        <SaveButton item={item} />
        <ShareAction title={item.title} text={year} url={item.sourceUrl} />
      </div>
    </article>
  );
}
