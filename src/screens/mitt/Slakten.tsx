import { BranchEmpty } from '../../components/BranchEmpty';
import { useMemo, useState } from 'react';
import { ItemLookup } from '../../components/ItemLookup';
import { ListItemSeries } from '../../components/ListItemSeries';
import { t, tCount } from '../../i18n/t';
import { recalled, remember, useRestoreScroll } from '../../nav/screenMemory';
import { filterPersons, lifespan, SEARCH_FROM, sortPersons } from '../../personal/persons';
import { findStreet } from '../../personal/places';
import type { Person } from '../../types';
import { KartDetail } from '../arkivet/KartDetail';
import { CatalogueLoad, PrivateLoad } from './loaders';
import { MAP_TARGET, SLAKTEN_PATH, STREET_TARGET } from './paths';
import { PersonCard } from './PersonCard';
import { StreetAlbum } from './StreetAlbum';

// Släkten i Stockholm (SPEC §3): slakten/<personId>/<karta-id | gata-slug>/<itemId>.
export function Slakten({ rest }: { rest: string[] }) {
  return <PrivateLoad>{({ family }) => <SlaktenBody persons={family?.persons ?? []} rest={rest} />}</PrivateLoad>;
}

function SlaktenBody({ persons, rest }: { persons: Person[]; rest: string[] }) {
  const [personId, target, itemId] = rest;
  if (persons.length === 0) return <BranchEmpty branch="slakten" />;
  if (!personId) return <PersonList persons={persons} />;
  const person = persons.find((p) => p.id === personId);
  if (!person) return <p>{t('slakten.notFound')}</p>;
  if (!target) return <CatalogueLoad>{(streets, maps) => <PersonCard person={person} streets={streets} maps={maps} />}</CatalogueLoad>;

  const base = `${SLAKTEN_PATH}/${encodeURIComponent(person.id)}/${target}`;
  if (target.startsWith(MAP_TARGET) && !itemId) return <KartDetail id={target.slice(MAP_TARGET.length)} />;
  // gata-<n>: the street of the person's n-th place. The street name itself never goes into the URL (GRIND 5, Bör 4).
  const place = target.startsWith(STREET_TARGET) ? person.places[Number(target.slice(STREET_TARGET.length))] : undefined;
  if (place) {
    return (
      <CatalogueLoad>
        {(streets) => {
          const street = findStreet(streets, place.street ?? place.address);
          if (!street) return <p>{t('slakten.notFound')}</p>;
          if (itemId) {
            const files = [`${street.slug}.json`];
            return (
              <ListItemSeries dir="gator" files={files} id={Number(itemId)} base={base}>
                <ItemLookup dir="gator" files={files} id={Number(itemId)} />
              </ListItemSeries>
            );
          }
          return <StreetScreen slug={street.slug} base={base} memoryKey={`${SLAKTEN_PATH.slice(1)}/${person.id}/${target}`} />;
        }}
      </CatalogueLoad>
    );
  }
  return <p>{t('slakten.notFound')}</p>;
}

function StreetScreen({ slug, base, memoryKey }: { slug: string; base: string; memoryKey: string }) {
  useRestoreScroll(memoryKey);
  return <StreetAlbum slug={slug} base={base} memoryKey={memoryKey} heading />;
}

function PersonList({ persons }: { persons: Person[] }) {
  const memoryKey = SLAKTEN_PATH.slice(1);
  const [query, setQuery] = useState(() => recalled(memoryKey).query ?? '');
  const sorted = useMemo(() => sortPersons(persons), [persons]);
  const searchable = persons.length > SEARCH_FROM;
  const shown = searchable ? filterPersons(sorted, query) : sorted;
  useRestoreScroll(memoryKey);

  const onSearch = (value: string) => {
    setQuery(value);
    remember(memoryKey, { query: value });
  };

  return (
    <div>
      {searchable && (
        <div className="search-field">
          <label htmlFor="person-search">{t('slakten.search')}</label>
          <input id="person-search" type="search" value={query} onChange={(e) => onSearch(e.target.value)} autoComplete="off" />
        </div>
      )}
      <p className="meta" role="status">
        {tCount('slakten.count', 'slakten.count.one', shown.length)}
      </p>
      {shown.length === 0 ? (
        <p>{t('slakten.noMatch')}</p>
      ) : (
        <ul className="map-list">
          {shown.map((person) => (
            <li key={person.id}>
              <a className="map-row" href={`#${SLAKTEN_PATH}/${encodeURIComponent(person.id)}`}>
                <span className="map-row-text">
                  <span className="map-row-title big-title">{person.name}</span>
                  <span className="meta">{[lifespan(person), person.relation].filter(Boolean).join(', ')}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
