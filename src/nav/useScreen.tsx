import { Suspense, lazy, type ReactNode } from 'react';
import { t } from '../i18n/t';
import { profile } from '../profile';
import { loadSession } from '../chat/session';
import { BranchScreen } from '../screens/BranchScreen';
import { Home } from '../screens/Home';
import { ImportScreen } from '../screens/ImportScreen';
import { ModeScreen } from '../screens/ModeScreen';
import type { BranchId, ModeId } from '../types';
import { branchLabel, modeLabel } from './labels';
import { backPath, resolveScreen, type Screen } from './routes';

// Loaded only on the dev server; the build drops it because import.meta.env.DEV is false there.
const GeorefTool = import.meta.env.DEV ? lazy(() => import('../screens/georef/GeorefTool')) : null;
// Fråga is its own chunk: profiles without features.chat (enkel) never load it.
const ChatScreen = lazy(async () => ({ default: (await import('../screens/chat/ChatScreen')).ChatScreen }));

export interface ScreenView {
  kind: Screen['kind'];
  title: string;
  screen: ReactNode;
  /** Where Back leads; undefined on the start screen. A mode root leads to '/' (the shells decide whether to show it). */
  back?: string;
  mode?: ModeId;
  branch?: BranchId;
  /** Levels below the branch root (0 on the branch root itself). */
  depth: number;
}

// The screen a route shows, with its title and Back target. Shared by the plain and the premium shell.
export function screenFor(route: string[]): ScreenView {
  const resolved = resolveScreen(profile, route);
  switch (resolved.kind) {
    case 'import':
      return { kind: 'import', title: t('import.title'), screen: <ImportScreen />, back: '/', depth: 0 };
    case 'chat':
      // Back leads to the screen Fråga was opened from.
      return {
        kind: 'chat',
        title: t('chat.title'),
        back: loadSession().returnTo,
        depth: 0,
        screen: (
          <Suspense fallback={<p role="status">{t('data.loading')}</p>}>
            <ChatScreen />
          </Suspense>
        ),
      };
    case 'georefTool':
      return {
        kind: 'georefTool',
        title: t('georefTool.title'),
        back: '/',
        depth: 0,
        screen: GeorefTool ? (
          <Suspense fallback={<p role="status">{t('data.loading')}</p>}>
            <GeorefTool mapId={resolved.mapId} />
          </Suspense>
        ) : (
          <Home />
        ),
      };
    case 'branch':
      return {
        kind: 'branch',
        title: branchLabel(resolved.branch),
        screen: <BranchScreen branch={resolved.branch} rest={resolved.rest} />,
        back: backPath(profile, route),
        mode: resolved.mode,
        branch: resolved.branch,
        depth: resolved.rest.length,
      };
    case 'mode':
      return {
        kind: 'mode',
        title: modeLabel(resolved.mode),
        screen: <ModeScreen mode={resolved.mode} />,
        back: backPath(profile, route.slice(0, 1)),
        mode: resolved.mode,
        depth: 0,
      };
    default:
      return { kind: 'home', title: profile.appName, screen: <Home />, depth: 0 };
  }
}
