import { useEffect, useRef, useState } from 'react';
import { AskFab } from '../chat/AskEntry';
import { PageHeader } from '../components/PageHeader';
import { FirstRun } from '../screens/intro/FirstRun';
import { hasSeenIntro } from '../screens/intro/introSeen';
import { AppBar, SentinelContext, TopSentinel, type AppBarVariant } from './AppBar';
import { backLabel } from './backLabel';
import { CHAT_SEGMENT, parsePath } from './routes';
import { TabBar } from './TabBar';
import { rememberRoute } from './tabMemory';
import type { ScreenView } from './useScreen';

function variantOf(view: ScreenView): AppBarVariant {
  if (view.kind === 'home') return 'home';
  if (view.kind === 'mode' || (view.kind === 'branch' && view.depth === 0)) return 'large';
  return 'inline';
}

// Premium shell (DESIGN-V2 §2.1): one tab bar, an app bar that changes with the scroll, a large page header on
// mode and branch roots, and the first-run intro when the session starts on the start screen.
export function PremiumShell({ route, view }: { route: string[]; view: ScreenView }) {
  const routeKey = route.join('/');
  const sentinel = useRef<HTMLDivElement>(null);
  // Only a session that starts on the start screen sees the intro; deep links and shortcuts go straight in.
  const [showIntro, setShowIntro] = useState(() => route.length === 0 && !hasSeenIntro());

  useEffect(() => {
    rememberRoute(route);
  }, [routeKey]);

  const variant = variantOf(view);
  // Mode roots are tab roots: the tab bar is the way back, so they get no Back.
  // Fråga can be opened from anywhere: its Back names the screen it was opened from.
  const label = view.kind === 'chat' && view.back !== undefined ? backLabel([...parsePath(view.back), CHAT_SEGMENT]) : backLabel(route);
  const back = view.kind === 'mode' || view.back === undefined ? undefined : { to: view.back, label };
  // Fråga floats on the start screen and on mode and branch roots; details have "Fråga om den här".
  const showAsk = view.kind === 'home' || view.kind === 'mode' || (view.kind === 'branch' && view.depth === 0);

  return (
    <SentinelContext.Provider value={sentinel}>
      <div className="shell" data-screen={view.kind}>
        <TabBar route={route} />
        <AppBar variant={variant} title={view.title} back={back} routeKey={routeKey} />
        <main id="main">
          {variant === 'inline' && <TopSentinel />}
          {view.kind === 'mode' && view.mode && <PageHeader kind="mode" mode={view.mode} />}
          {view.kind === 'branch' && view.depth === 0 && view.mode && (
            <PageHeader kind="branch" mode={view.mode} branch={view.branch} />
          )}
          {view.screen}
        </main>
        {showAsk && !showIntro && <AskFab />}
        {showIntro && <FirstRun onDone={() => setShowIntro(false)} />}
      </div>
    </SentinelContext.Provider>
  );
}
