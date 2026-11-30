import { useEffect } from 'react';
import { BackButton } from './nav/BackButton';
import { BottomTabs } from './nav/BottomTabs';
import { branchLabel, modeLabel } from './nav/labels';
import { backPath, modeOfBranch } from './nav/routes';
import { forgetUnlessAncestor, hasMemory } from './nav/screenMemory';
import { useRoute } from './nav/useRoute';
import { profile } from './profile';
import { BranchScreen } from './screens/BranchScreen';
import { Home } from './screens/Home';
import { ModeScreen } from './screens/ModeScreen';
import type { BranchId, ModeId } from './types';

// App shell: header row, one screen, and navigation as the profile prescribes.
export function App() {
  const route = useRoute();
  const [first, second] = route;

  const mode = first && first in profile.modes ? (first as ModeId) : undefined;
  const branch = mode && second && modeOfBranch(profile, second) === mode ? second : undefined;

  let title = profile.appName;
  let screen = <Home />;
  if (mode && branch) {
    title = branchLabel(branch);
    screen = <BranchScreen branch={branch as BranchId} rest={route.slice(2)} />;
  } else if (mode) {
    title = modeLabel(mode);
    screen = <ModeScreen mode={mode} />;
  }

  // A new screen starts at the top, as a page load would.
  const routeKey = route.join('/');
  // Memory of lists survives only a trip to a map and back. A screen with saved memory restores its own position.
  useEffect(() => {
    forgetUnlessAncestor(routeKey);
    if (!hasMemory(routeKey)) window.scrollTo(0, 0);
  }, [routeKey]);

  const atHome = !mode;
  return (
    <div className="shell">
      <header className="app-header">
        {!atHome && <BackButton to={backPath(profile, branch ? route : route.slice(0, 1))} />}
        <h1>{title}</h1>
      </header>
      <main id="main">{screen}</main>
      {profile.navigation === 'bottom-tabs' && (
        <BottomTabs modes={Object.keys(profile.modes)} current={mode} />
      )}
    </div>
  );
}
