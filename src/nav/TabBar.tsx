import type { MouseEvent } from 'react';
import { IconStrata, ModeIcon } from '../components/icons';
import { Wordmark } from '../components/Wordmark';
import { t, tOr } from '../i18n/t';
import { profile } from '../profile';
import { modeLabel } from './labels';
import { isTabRoot, tabHref } from './tabMemory';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The one navigation of the premium look (DESIGN-V2 §1.1): Start plus one tab per mode. A bottom bar on phones,
// a top bar with the wordmark on desktop (CSS). Each tab returns to the last screen visited under it; tapping
// the active tab again scrolls to the top, or goes back to the tab's root.
export function TabBar({ route }: { route: string[] }) {
  const modes = Object.keys(profile.modes);
  const first = route[0] ?? '';
  const current = modes.includes(first) ? first : '';
  const tabs = ['', ...modes];

  const onTap = (tab: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (tab !== current || event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (isTabRoot(tab, route)) window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    else window.location.hash = `#/${tab}`;
  };

  return (
    <nav className="tab-bar" aria-label={t('nav.main')}>
      <Wordmark className="tab-bar-wordmark" />
      <div className="tab-bar-tabs">
        {tabs.map((tab) => {
          const label = tab ? modeLabel(tab) : t('tab.start');
          const short = tab ? tOr(`tab.short.${tab}`, '') : '';
          return (
            <a key={tab || 'start'} href={tabHref(tab, route)} onClick={onTap(tab)}
              aria-current={tab === current ? 'page' : undefined} className={short ? 'has-short' : undefined}>
              <span className="tab-icon">{tab ? <ModeIcon mode={tab} /> : <IconStrata />}</span>
              <span className="tab-label">{label}</span>
              {short && <span className="tab-label-short" aria-hidden="true">{short}</span>}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
