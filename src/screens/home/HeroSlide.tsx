import { CatalogImage } from '../../components/CatalogImage';
import { altText } from '../../components/altText';
import { useDagensItem } from '../../content/useDagens';
import { t } from '../../i18n/t';
import { profile } from '../../profile';
import type { DailyStory, MapDetail } from '../../types';
import { todayLabel } from './HomeHero';

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

interface Props {
  story: DailyStory;
  position: number;
  total: number;
  active: boolean;
  // The current slide and its neighbours fetch their detail file; the rest stay empty frames until reached.
  near: boolean;
  onRetry: () => void;
}

// One slide of the Home hero (DESIGN-V2 §3.1): picture edge to edge, title, year and the full credit row visible
// without expanding anything (hard rules 1 and 2). Slides that are not current are inert, so Tab never lands in a
// picture that is off screen.
export function HeroSlide({ story, position, total, active, near, onRetry }: Props) {
  const label = t('home.slides.slide', { n: position + 1, total });
  const frame = { role: 'group', 'aria-roledescription': t('home.slides.role'), 'aria-label': label, ...(active ? {} : { inert: '' }) };
  if (!near) return <div className="hero-slide" {...frame} />;
  return <SlideBody story={story} first={position === 0} active={active} onRetry={onRetry} frame={frame} />;
}

interface BodyProps {
  story: DailyStory;
  first: boolean;
  active: boolean;
  onRetry: () => void;
  frame: Record<string, string>;
}

function SlideBody({ story, first, active, onRetry, frame }: BodyProps) {
  const { state } = useDagensItem(story);
  const overline = first ? t('home.dagens.overline', { date: todayLabel() }) : t('home.slides.overline');
  if (state.status !== 'ready') {
    return (
      <div className={`hero-slide is-${state.status}`} {...frame}>
        <div className="hero-content">
          <p className="hero-overline">{overline}</p>
          {state.status === 'loading' ? (
            <>
              <span className="hero-skeleton-bar" aria-hidden="true" />
              <span className="hero-skeleton-bar is-short" aria-hidden="true" />
              {active && <p role="status" className="visually-hidden">{t('home.slides.loading')}</p>}
            </>
          ) : (
            <div className="hero-panel" role={active ? 'alert' : undefined}>
              <p>{t(first ? 'home.dagens.error' : 'home.slides.error')}</p>
              <button type="button" className="action-button is-primary" onClick={onRetry}>{t('action.retry')}</button>
            </div>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="hero-slide is-item" {...frame}>
      <div className="hero-media">
        {/* Neighbours show the thumbnail only; the ~3000 px zoom image is fetched for the current slide. */}
        <CatalogImage thumb={state.data.thumb} zoom={active ? state.data.zoom : undefined} alt={altText(state.data)} />
      </div>
      <div className="hero-content">
        <p className="hero-overline">{overline}</p>
        <SlideText item={state.data} first={first} />
      </div>
    </div>
  );
}

function SlideText({ item, first }: { item: MapDetail; first: boolean }) {
  const year = item.year.label !== '-' ? item.year.label : item.madeAt;
  const read = () => {
    document.getElementById('dagens-text')?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <>
      <h2 className="hero-title">{item.title}</h2>
      {year && <p className="hero-year">{year}</p>}
      <p className="hero-credit">
        {item.creator} · {item.institution} · {item.licence} ·{' '}
        <a href={item.sourceUrl} target={newTab} rel="noreferrer">{t('source.link')} ↗</a>
      </p>
      <button type="button" className="glass-button" onClick={read}>
        {t(first ? 'home.hero.read' : 'home.slides.read')}
      </button>
    </>
  );
}
