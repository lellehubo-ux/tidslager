import { createContext, useContext, useEffect, type RefObject } from 'react';
import { Wordmark } from '../components/Wordmark';
import { setChromeColor } from '../theme/applyTheme';
import { BackButton } from './BackButton';
import { useScrolledPast } from './useScrolledPast';

export type AppBarVariant = 'home' | 'large' | 'inline';

/** The element whose scrolling past the bar changes it: the hero's foot, the page header's foot or the top of main. */
export const SentinelContext = createContext<RefObject<HTMLDivElement>>({ current: null });
export const useSentinel = () => useContext(SentinelContext);

interface Props {
  variant: AppBarVariant;
  title: string;
  back?: { to: string; label: string };
  routeKey: string;
}

const cssColor = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

// Premium app bar (DESIGN-V2 §2.2). Home: the wordmark over the hero, glass once the hero has gone by.
// Large: transparent above the page header, and the title fades in when the header's large title has gone by.
// Inline: the screen's title (the one h1) next to Back.
export function AppBar({ variant, title, back, routeKey }: Props) {
  const sentinel = useSentinel();
  const scrolled = useScrolledPast(sentinel, `${routeKey}|${variant}`);

  // Over the hero the status bar takes the map table's colour; paper everywhere else.
  useEffect(() => {
    if (variant !== 'home') return;
    setChromeColor(cssColor(scrolled ? '--color-paper' : '--color-map-table'));
    return () => setChromeColor(cssColor('--color-paper'));
  }, [variant, scrolled]);

  return (
    <header className="app-bar" data-variant={variant} data-scrolled={scrolled ? 'true' : 'false'}
      data-back={back ? 'true' : 'false'}>
      <div className="app-bar-inner">
        {back && <BackButton to={back.to} label={back.label} />}
        {variant === 'home' && <Wordmark className="app-bar-wordmark" />}
        {variant === 'large' && <p className="app-bar-title" aria-hidden="true">{title}</p>}
        {variant === 'inline' && (
          // Back already names the branch ("‹ Kartboken"): the same word twice is noise, so the h1 stays for screen readers only.
          <h1 className={back?.label === title ? 'visually-hidden' : 'app-bar-title'}>{title}</h1>
        )}
      </div>
    </header>
  );
}

// Zero-height marker at the top of an inline screen: the bar turns to glass once content scrolls beneath it.
export function TopSentinel() {
  const ref = useSentinel();
  return <div ref={ref} className="page-sentinel" aria-hidden="true" />;
}
