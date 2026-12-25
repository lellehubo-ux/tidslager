import { BranchEmpty } from '../../components/BranchEmpty';
import { t } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { unsave, useSaved } from '../../saved/savedStore';

// Sparat: what the user saved, newest first. Each row opens the item in the view it was saved from.
export function Sparat() {
  useRestoreScroll('mitt-stockholm/sparat');
  const saved = useSaved();
  return (
    <section>
      <p>{t('saved.intro')}</p>
      {saved.length === 0 ? (
        <BranchEmpty branch="sparat" />
      ) : (
        <ul className="map-list">
          {saved.map((s) => (
            <li key={s.id}>
              <a className="map-row" href={`#${s.path}`}>
                {s.thumb && <img src={s.thumb} alt="" loading="lazy" width={96} height={96} />}
                <span className="map-row-text">
                  {s.year && <span className="map-row-year">{s.year}</span>}
                  <span className="map-row-title">{s.title}</span>
                </span>
              </a>
              <button
                type="button"
                className="action-button saved-remove"
                aria-label={t('saved.removeRowLabel', { title: s.title })}
                onClick={() => unsave(s.id)}
              >
                {t('saved.removeRow')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
