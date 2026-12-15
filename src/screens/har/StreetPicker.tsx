import { useState } from 'react';
import { t, tCount } from '../../i18n/t';
import type { StreetIndexEntry } from '../../types';

// Fallback for Bilder härifrån: pick a street from the catalogue's own list. Filters locally,
// never asks Nominatim (its policy forbids autocomplete).
export function StreetPicker({ streets, base }: { streets: StreetIndexEntry[]; base: string }) {
  const [query, setQuery] = useState('');
  const shown = filterStreets(streets, query);
  return (
    <section>
      <h2>{t('har.pick.heading')}</h2>
      <div className="search-field">
        <label htmlFor="street-search">{t('har.pick.search')}</label>
        <input id="street-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </div>
      {shown.length === 0 ? (
        <p>{t('har.pick.none')}</p>
      ) : (
        <ul className="map-list">
          {shown.map((street) => (
            <li key={street.slug}>
              <a className="map-row" href={`#${base}/${encodeURIComponent(street.aliasOf ?? street.slug)}`}>
                <span className="map-row-text">
                  <span className="map-row-title">{street.name}</span>
                  <span className="meta">{tCount('tidslinje.count', 'tidslinje.count.one', street.count)}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Streets whose name contains the query, ignoring case, sorted by Swedish name order.
export function filterStreets(streets: StreetIndexEntry[], query: string): StreetIndexEntry[] {
  const q = query.trim().toLocaleLowerCase('sv');
  return streets
    .filter((s) => !q || s.name.toLocaleLowerCase('sv').includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'sv'));
}
