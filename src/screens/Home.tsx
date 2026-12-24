import { FeatureCards } from '../components/FeatureCards';
import { t } from '../i18n/t';
import { BigButtons } from '../nav/BigButtons';
import { modeLabel } from '../nav/labels';
import { profile } from '../profile';
import { premium } from '../profile/look';
import { DagensCard } from './DagensCard';

// Start screen: Dagens tidsresa, then the profile's way in (big buttons or mode cards).
export function Home() {
  const modes = Object.keys(profile.modes);
  return (
    <div className="home">
      <DagensCard />
      {profile.navigation === 'big-buttons' ? (
        <BigButtons />
      ) : (
        <section aria-labelledby="modes-heading">
          <h2 id="modes-heading">{t('home.modes.heading')}</h2>
          {premium ? (
            <FeatureCards
              large
              cards={modes.map((mode) => ({ id: mode, href: `#/${mode}`, title: modeLabel(mode), leadKey: `modeLead.${mode}` }))}
            />
          ) : (
            <ul className="mode-cards">
              {modes.map((mode) => (
                <li key={mode}>
                  <a href={`#/${mode}`}>{modeLabel(mode)}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
