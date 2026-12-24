import { CARD_IMAGES } from '../content/cardImages';
import { useJson } from '../data/useJson';
import { tOr } from '../i18n/t';
import type { ListItem } from '../types';

interface Card {
  /** Mode or branch id: picks the picture (cardImages.ts). */
  id: string;
  href: string;
  title: string;
  /** i18n key of the one-line explanation. */
  leadKey: string;
}

// Premium look: cards with a catalogue map as picture, a name and one line on what you get there.
// The catalogue is already cached by the service worker; while it loads the cards show without pictures.
export function FeatureCards({ cards, large = false }: { cards: Card[]; large?: boolean }) {
  const { state } = useJson<ListItem[]>('kartor.json');
  const maps = state.status === 'ready' ? state.data : [];
  return (
    <ul className={`feature-cards${large ? ' is-large' : ''}`}>
      {cards.map((card) => {
        const thumb = maps.find((m) => m.id === CARD_IMAGES[card.id])?.thumb;
        return (
          <li key={card.id}>
            <a className="feature-card" href={card.href}>
              <span className="feature-card-image">{thumb && <img src={thumb} alt="" loading="lazy" />}</span>
              <span className="feature-card-text">
                <span className="feature-card-title">{card.title}</span>
                <span className="feature-card-lead">{tOr(card.leadKey, '')}</span>
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
