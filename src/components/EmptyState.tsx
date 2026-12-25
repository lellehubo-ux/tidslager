import type { ReactNode } from 'react';
import { useCatalogMap } from '../content/useCatalogMap';
import { t } from '../i18n/t';
import { profile } from '../profile';

const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;

type Action = { href: string; label: string } | { onClick: () => void; label: string };

interface Props {
  /** A public catalogue map (CARD_IMAGES), shown small with its full credit. Never private data. */
  imageId?: number;
  icon?: ReactNode;
  title: string;
  text: string;
  action?: Action;
  /** Primary when the action is the only way forward. */
  primary?: boolean;
}

// A calm empty or error state for the premium look (DESIGN-V2 §8): picture, title, one line and one way on.
export function EmptyState({ imageId, icon, title, text, action, primary = false }: Props) {
  const map = useCatalogMap(imageId);
  const buttonClass = `action-button ${primary ? 'is-primary' : 'is-secondary'}`;
  return (
    <div className="empty-state">
      {imageId !== undefined && (
        <figure className="empty-figure">
          <span className="empty-image">{map && <img src={map.thumb} alt="" loading="lazy" />}</span>
          {map && (
            <figcaption className="empty-credit">
              {t('empty.credit', { upphov: map.creator })} · {map.institution} · {map.licence} ·{' '}
              <a href={map.sourceUrl} target={newTab} rel="noreferrer">{t('source.link')}&nbsp;↗</a>
            </figcaption>
          )}
        </figure>
      )}
      {icon && <span className="empty-icon">{icon}</span>}
      <h2 className="empty-title">{title}</h2>
      <p className="empty-text">{text}</p>
      {action && 'href' in action && <a className={buttonClass} href={action.href}>{action.label}</a>}
      {action && 'onClick' in action && (
        <button type="button" className={buttonClass} onClick={action.onClick}>{action.label}</button>
      )}
    </div>
  );
}
