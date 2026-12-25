import { t } from '../i18n/t';
import { BigButtons } from '../nav/BigButtons';
import { modeLabel } from '../nav/labels';
import { profile } from '../profile';
import { premium } from '../profile/look';
import { DagensCard } from './DagensCard';
import { HomePremium } from './home/HomePremium';

// Start screen: Dagens tidsresa, then the profile's way in (big buttons or mode cards).
// The premium look has its own Home: a hero and shelves, with the tab bar as the only navigation.
export function Home() {
  if (premium) return <HomePremium />;
  const modes = Object.keys(profile.modes);
  return (
    <div className="home">
      <DagensCard />
      {profile.navigation === 'big-buttons' ? (
        <BigButtons />
      ) : (
        <section aria-labelledby="modes-heading">
          <h2 id="modes-heading">{t('home.modes.heading')}</h2>
          <ul className="mode-cards">
            {modes.map((mode) => (
              <li key={mode}>
                <a href={`#/${mode}`}>{modeLabel(mode)}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
