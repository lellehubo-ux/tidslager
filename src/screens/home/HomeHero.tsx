import { CatalogImage } from '../../components/CatalogImage';
import { altText } from '../../components/altText';
import { t } from '../../i18n/t';
import { useSentinel } from '../../nav/AppBar';
import { profile } from '../../profile';
import type { ListItem } from '../../types';

export type HeroContent =
  | { kind: 'loading' }
  | { kind: 'error'; retry: () => void }
  // `overline: false` drops "Dagens tidsresa · <date>", for a cover that is not today's story.
  | { kind: 'item'; item: ListItem; title: string; year?: string; text?: string; readable: boolean; overline?: false };

export const todayLabel = () => new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long' }).format(new Date());
const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The cover of the premium Home (DESIGN-V2 §3.1): a catalogue picture edge to edge under the status bar, the title
// on a scrim, and the credit row visible without expanding anything (hard rules 1 and 2). The frame renders at
// once, so loading shows a quiet skeleton rather than a line of text.
export function HomeHero({ content }: { content: HeroContent }) {
  const sentinel = useSentinel();
  return (
    <section className={`hero is-${content.kind}`} aria-labelledby="hero-title">
      <div className="hero-media">
        {content.kind === 'item' && (
          <CatalogImage thumb={content.item.thumb} zoom={content.item.zoom} alt={altText(content.item)} />
        )}
      </div>
      <div className="hero-content">
        {!(content.kind === 'item' && content.overline === false) && (
          <p className="hero-overline">{t('home.dagens.overline', { date: todayLabel() })}</p>
        )}
        {content.kind === 'loading' && (
          <>
            <h1 id="hero-title" className="visually-hidden">{t('home.dagens.heading')}</h1>
            <span className="hero-skeleton-bar" aria-hidden="true" />
            <span className="hero-skeleton-bar is-short" aria-hidden="true" />
            <p role="status" className="visually-hidden">{t('home.dagens.loading')}</p>
          </>
        )}
        {content.kind === 'error' && (
          <div className="hero-panel" role="alert">
            <h1 id="hero-title" className="visually-hidden">{t('home.dagens.heading')}</h1>
            <p>{t('home.dagens.error')}</p>
            <button type="button" className="action-button is-primary" onClick={content.retry}>{t('action.retry')}</button>
          </div>
        )}
        {content.kind === 'item' && <HeroText content={content} />}
      </div>
      <div ref={sentinel} className="hero-sentinel" aria-hidden="true" />
    </section>
  );
}

function HeroText({ content }: { content: Extract<HeroContent, { kind: 'item' }> }) {
  const { item } = content;
  const read = () => {
    document.getElementById('dagens-text')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <>
      <h1 id="hero-title" className="hero-title">{content.title}</h1>
      {content.year && <p className="hero-year">{content.year}</p>}
      {content.text && <p className="hero-text">{content.text}</p>}
      <p className="hero-credit">
        {item.creator} · {item.institution} · {item.licence} ·{' '}
        <a href={item.sourceUrl} target={newTab} rel="noreferrer">{t('source.link')} ↗</a>
      </p>
      {content.readable && (
        <button type="button" className="glass-button" onClick={read}>{t('home.hero.read')}</button>
      )}
    </>
  );
}
