import { BackButton } from './nav/BackButton';
import { BottomTabs } from './nav/BottomTabs';
import { branchLabel, modeLabel } from './nav/labels';
import { backPath, modeOfBranch } from './nav/routes';
import { useRoute } from './nav/useRoute';
import { profile } from './profile';
import { BranchPlaceholder } from './screens/BranchPlaceholder';
import { Home } from './screens/Home';
import { ModeScreen } from './screens/ModeScreen';
import type { ModeId } from './types';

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
    screen = <BranchPlaceholder />;
  } else if (mode) {
    title = modeLabel(mode);
    screen = <ModeScreen mode={mode} />;
  }

  const atHome = !mode;
  return (
    <div className="shell">
      <header className="app-header">
        {!atHome && <BackButton to={backPath(profile, route.slice(0, branch ? 2 : 1))} />}
        <h1>{title}</h1>
      </header>
      <main id="main">{screen}</main>
      {profile.navigation === 'bottom-tabs' && (
        <BottomTabs modes={Object.keys(profile.modes)} current={mode} />
      )}
    </div>
  );
}
