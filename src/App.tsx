import { useLayoutEffect } from 'react';
import { BackButton } from './nav/BackButton';
import { BottomTabs } from './nav/BottomTabs';
import { PremiumShell } from './nav/PremiumShell';
import { forgetUnlessAncestor, hasMemory } from './nav/screenMemory';
import { useRoute } from './nav/useRoute';
import { screenFor } from './nav/useScreen';
import { profile } from './profile';
import { premium } from './profile/look';

// App shell: header row, one screen, and navigation as the profile prescribes.
// The premium look has its own shell (one tab bar, app bar, page headers); the plain look renders as in enkel-v1.0.
export function App() {
  const route = useRoute();
  const view = screenFor(route);

  // A new screen starts at the top, as a page load would. Layout effect: the reset happens before paint,
  // so a page transition never shows the old scroll position.
  const routeKey = route.join('/');
  // Memory of lists survives only a trip to a map and back. A screen with saved memory restores its own position.
  useLayoutEffect(() => {
    forgetUnlessAncestor(routeKey);
    if (!hasMemory(routeKey)) window.scrollTo(0, 0);
  }, [routeKey]);

  if (premium) return <PremiumShell route={route} view={view} />;

  return (
    <div className="shell">
      <header className="app-header">
        {view.back !== undefined && <BackButton to={view.back} />}
        <h1>{view.title}</h1>
      </header>
      <main id="main">{view.screen}</main>
      {profile.navigation === 'bottom-tabs' && (
        <BottomTabs modes={Object.keys(profile.modes)} current={view.mode} />
      )}
    </div>
  );
}
