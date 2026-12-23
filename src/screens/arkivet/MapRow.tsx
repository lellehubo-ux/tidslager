import { yearText } from '../../arkivet/maps';
import type { ListItem } from '../../types';

interface Props {
  item: ListItem;
  base: string;
  // Compact rows (authority lists) skip the thumbnail so 38 long lists stay light.
  compact?: boolean;
  // Mixed lists (the timeline) say what each row is: "Foto", "Karta", "Ritning".
  showType?: boolean;
  // The route segment of the item view, when it is not the bare id (Släkten: "karta-<id>").
  segment?: string;
  // An extra line under the title, e.g. "12 kontrollpunkter" in Kartan under fötterna.
  note?: string;
}

// One item in a list: year large, thumbnail from `bild`, title and creator. A link to the item view.
export function MapRow({ item, base, compact = false, showType = false, segment = String(item.id), note }: Props) {
  return (
    <li>
      <a className="map-row" href={`#${base}/${segment}`}>
        {!compact && <img src={item.thumb} alt="" loading="lazy" width={96} height={96} />}
        <span className="map-row-text">
          <span className="map-row-year">{yearText(item)}</span>
          <span className="map-row-title">{item.title}</span>
          {!compact && <span className="meta">{showType ? `${item.type}, ${item.creator}` : item.creator}</span>}
          {note && <span className="meta">{note}</span>}
        </span>
      </a>
    </li>
  );
}
