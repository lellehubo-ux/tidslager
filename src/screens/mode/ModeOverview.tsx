import { BranchRow } from '../../components/BranchRow';
import { CardCredit } from '../../components/CardCredit';
import { NeedsTag } from '../../components/NeedsTag';
import { CARD_IMAGES } from '../../content/cardImages';
import { useCatalogMap } from '../../content/useCatalogMap';
import { t, tOr } from '../../i18n/t';
import { BRANCH_NEEDS, UNBUILT, featuredOf } from '../../nav/featured';
import { branchLabel, modeLabel } from '../../nav/labels';
import { profile } from '../../profile';
import type { BranchId, ModeId } from '../../types';

// A mode screen in the premium look (DESIGN-V2 §4): the page header comes from the shell; here follow
// "Börja här" with one or two large cards and "Mer i <mode>" as a grouped list. The one picture is a public catalogue map
// with its credit line; the list rows show the mode's icon, so no map appears without its credit.
export function ModeOverview({ mode }: { mode: ModeId }) {
  const branches: BranchId[] = profile.modes[mode] ?? [];
  const featured = featuredOf(mode, branches.filter((b) => !UNBUILT.includes(b)));
  const rest = branches.filter((b) => !featured.includes(b));

  return (
    <div className="mode-overview">
      {featured.length > 0 && (
        <section className="mode-featured" aria-labelledby="mode-start">
          <h2 id="mode-start" className="overline">{t('mode.start')}</h2>
          {featured.map((branch) => <FeaturedCard key={branch} mode={mode} branch={branch} />)}
        </section>
      )}
      {rest.length > 0 && (
        <section className="mode-more" aria-labelledby="mode-more">
          <h2 id="mode-more" className="overline">{t('mode.more', { mode: modeLabel(mode) })}</h2>
          <ul className="inset-list">
            {rest.map((branch) => (
              <BranchRow key={branch} branch={branch} href={`#/${mode}/${branch}`} mode={mode}
                unbuilt={UNBUILT.includes(branch)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function FeaturedCard({ mode, branch }: { mode: ModeId; branch: BranchId }) {
  const needs = BRANCH_NEEDS[branch];
  const map = useCatalogMap(CARD_IMAGES[branch]);
  return (
    <div className="featured-item">
      <a className="featured-card" href={`#/${mode}/${branch}`}>
        <span className="featured-card-image">{map && <img src={map.thumb} alt="" />}</span>
        <span className="featured-card-body">
          <span className="featured-card-title">{branchLabel(branch)}</span>
          <span className="featured-card-lead">{tOr(`branchLead.${branch}`, '')}</span>
          <span className="featured-card-foot">
            {needs ? <NeedsTag needs={needs} /> : <span />}
            <span className="pill-button is-primary">{t('mode.open')}</span>
          </span>
        </span>
      </a>
      {map && <CardCredit item={map} />}
    </div>
  );
}
