import { t } from '../i18n/t';
import { modeLabel } from './labels';

// Standard profile: one tab per mode the profile has.
export function BottomTabs({ modes, current }: { modes: string[]; current: string | undefined }) {
  return (
    <nav className="bottom-tabs" aria-label={t('nav.main')}>
      {modes.map((mode) => (
        <a key={mode} href={`#/${mode}`} aria-current={mode === current ? 'page' : undefined}>
          {modeLabel(mode)}
        </a>
      ))}
    </nav>
  );
}
