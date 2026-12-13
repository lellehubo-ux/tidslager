import { yearText } from '../../arkivet/maps';
import type { ListItem } from '../../types';

interface Props {
  item: ListItem;
  base: string;
  // Compact rows (authority lists) skip the thumbnail so 38 long lists stay light.
  compact?: boolean;
  // Mixed lists (the timeline) say what each row is: "Foto", "Karta", "Ritning".
  showType?: boolean;
}

// One item in a list: year large, thumbnail from `bild`, title and creator. A link to the item view.
export function MapRow({ item, base, compact = false, showType = false }: Props) {
  return (
    <li>
      <a className="map-row" href={`#${base}/${item.id}`}>
        {!compact && <img src={item.thumb} alt="" loading="lazy" width={96} height={96} />}
        <span className="map-row-text">
          <span className="map-row-year">{yearText(item)}</span>
          <span className="map-row-title">{item.title}</span>
          {!compact && <span className="meta">{showType ? `${item.type}, ${item.creator}` : item.creator}</span>}
        </span>
      </a>
    </li>
  );
}
