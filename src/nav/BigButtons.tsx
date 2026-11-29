import { useMemo } from 'react';
import { profile } from '../profile';
import { homeButtonLabel } from './labels';
import { pathFor } from './routes';

// Enkel profile: large text buttons from profile.homeButtons, in the profile's order.
export function BigButtons() {
  const buttons = useMemo(
    () =>
      profile.homeButtons.flatMap((id) => {
        const path = pathFor(profile, id);
        return path ? [{ id, path }] : [];
      }),
    [],
  );

  return (
    <nav className="big-buttons">
      {buttons.map(({ id, path }) => (
        <a key={id} className="big-button" href={`#${path}`}>
          {homeButtonLabel(id)}
        </a>
      ))}
    </nav>
  );
}
