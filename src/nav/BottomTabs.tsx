import { ModeIcon } from '../components/icons';
import { t } from '../i18n/t';
import { modeLabel } from './labels';

// Standard profile: one tab per mode the profile has, with a line icon above the label.
export function BottomTabs({ modes, current }: { modes: string[]; current: string | undefined }) {
  return (
    <nav className="bottom-tabs" aria-label={t('nav.main')}>
      {modes.map((mode) => (
        <a key={mode} href={`#/${mode}`} aria-current={mode === current ? 'page' : undefined}>
          <ModeIcon mode={mode} />
          <span className="tab-label">{modeLabel(mode)}</span>
        </a>
      ))}
    </nav>
  );
}
