import { CARD_IMAGES } from '../content/cardImages';
import { t, type StringKey } from '../i18n/t';
import { IMPORT_SEGMENT, pathFor } from '../nav/routes';
import { profile } from '../profile';
import { premium } from '../profile/look';
import { EmptyState } from './EmptyState';

type Empty = 'promenader' | 'forsvunnet' | 'sparat' | 'mina-gator' | 'slakten' | 'minnen' | 'kartboken' | 'tona';

// Title, the screen's own text and where the button leads, per branch (DESIGN-V2 §8). The text keys are the
// ones the plain look already shows, unchanged.
// `howTo` replaces the text when the profile has the on-device import; the button then leads there, so an empty
// personal branch is never a dead end.
const EMPTY: Record<Empty, { title: StringKey; text: StringKey; to?: { id: string; label: StringKey }; howTo?: StringKey }> = {
  promenader: { title: 'empty.walk.title', text: 'walk.empty', to: { id: 'kartboken', label: 'empty.toArchive' } },
  forsvunnet: { title: 'empty.forsvunnet.title', text: 'forsvunnet.empty', to: { id: 'tona', label: 'home.tona.title' } },
  sparat: { title: 'empty.saved.title', text: 'saved.empty', to: { id: 'kartboken', label: 'empty.toArchive' } },
  'mina-gator': { title: 'empty.minagator.title', text: 'minagator.empty', howTo: 'empty.minagator.howto' },
  slakten: { title: 'empty.slakten.title', text: 'slakten.empty', howTo: 'empty.slakten.howto' },
  minnen: { title: 'empty.minnen.title', text: 'branch.soon', to: { id: 'mitt-stockholm', label: 'empty.toMine' } },
  kartboken: { title: 'empty.kartboken.title', text: 'kartboken.empty' },
  tona: { title: 'empty.tona.title', text: 'tona.empty', to: { id: 'kartboken', label: 'empty.toArchive' } },
};

// The empty view of a branch: the plain look keeps its one paragraph; the premium look gets a picture, a title
// and one way on. `onShowAll` resets a filter (Kartboken).
export function BranchEmpty({ branch, onShowAll }: { branch: Empty; onShowAll?: () => void }) {
  const entry = EMPTY[branch];
  if (!premium) return <p>{t(entry.text)}</p>;
  const path = entry.to && pathFor(profile, entry.to.id);
  const toImport = entry.howTo && profile.features.import;
  const action = onShowAll
    ? { onClick: onShowAll, label: t('empty.showAll') }
    : toImport ? { href: `#/${IMPORT_SEGMENT}`, label: t('empty.toImport') }
    : path && entry.to ? { href: `#${path}`, label: t(entry.to.label) } : undefined;
  const text = toImport && entry.howTo ? entry.howTo : entry.text;
  return <EmptyState imageId={CARD_IMAGES[branch]} title={t(entry.title)} text={t(text)} action={action} primary={!!action} />;
}
