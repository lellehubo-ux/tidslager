import { Wordmark } from '../../components/Wordmark';
import { t } from '../../i18n/t';

// The quiet end of Home: a gold rule, the wordmark and where everything comes from.
export function Colophon() {
  return (
    <footer className="colophon">
      <span className="colophon-rule" aria-hidden="true" />
      <Wordmark className="colophon-wordmark" />
      <p className="meta">{t('home.colophon')}</p>
    </footer>
  );
}
