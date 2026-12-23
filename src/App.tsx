import { Suspense, lazy, useEffect } from 'react';
import { t } from './i18n/t';
import { BackButton } from './nav/BackButton';
import { BottomTabs } from './nav/BottomTabs';
import { branchLabel, modeLabel } from './nav/labels';
import { backPath, resolveScreen } from './nav/routes';
import { forgetUnlessAncestor, hasMemory } from './nav/screenMemory';
import { useRoute } from './nav/useRoute';
import { profile } from './profile';
import { BranchScreen } from './screens/BranchScreen';
import { Home } from './screens/Home';
import { ImportScreen } from './screens/ImportScreen';
import { ModeScreen } from './screens/ModeScreen';

// Loaded only on the dev server; the build drops it because import.meta.env.DEV is false there.
const GeorefTool = import.meta.env.DEV ? lazy(() => import('./screens/georef/GeorefTool')) : null;

// App shell: header row, one screen, and navigation as the profile prescribes.
export function App() {
  const route = useRoute();
  const resolved = resolveScreen(profile, route);

  let title = profile.appName;
  let screen = <Home />;
  let back: string | undefined;
  let mode: string | undefined;
  switch (resolved.kind) {
    case 'import':
      title = t('import.title');
      screen = <ImportScreen />;
      back = '/';
      break;
    case 'georefTool':
      title = t('georefTool.title');
      back = '/';
      if (GeorefTool) {
        screen = (
          <Suspense fallback={<p role="status">{t('data.loading')}</p>}>
            <GeorefTool mapId={resolved.mapId} />
          </Suspense>
        );
      }
      break;
    case 'branch':
      mode = resolved.mode;
      title = branchLabel(resolved.branch);
      screen = <BranchScreen branch={resolved.branch} rest={resolved.rest} />;
      back = backPath(profile, route);
      break;
    case 'mode':
      mode = resolved.mode;
      title = modeLabel(resolved.mode);
      screen = <ModeScreen mode={resolved.mode} />;
      back = backPath(profile, route.slice(0, 1));
      break;
  }

  // A new screen starts at the top, as a page load would.
  const routeKey = route.join('/');
  // Memory of lists survives only a trip to a map and back. A screen with saved memory restores its own position.
  useEffect(() => {
    forgetUnlessAncestor(routeKey);
    if (!hasMemory(routeKey)) window.scrollTo(0, 0);
  }, [routeKey]);

  return (
    <div className="shell">
      <header className="app-header">
        {back !== undefined && <BackButton to={back} />}
        <h1>{title}</h1>
      </header>
      <main id="main">{screen}</main>
      {profile.navigation === 'bottom-tabs' && (
        <BottomTabs modes={Object.keys(profile.modes)} current={mode} />
      )}
    </div>
  );
}
