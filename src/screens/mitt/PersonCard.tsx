import { t, tOr } from '../../i18n/t';
import { useRestoreScroll } from '../../nav/screenMemory';
import { profile } from '../../profile';
import { lifeRange, lifespan } from '../../personal/persons';
import { findStreet, parishMapsFor, yearRange } from '../../personal/places';
import { useAttachment } from '../../personal/usePrivateData';
import type { Attachment, ListItem, Person, PersonPlace, StreetIndexEntry } from '../../types';
import { MapRow } from '../arkivet/MapRow';
import { MAP_TARGET, SLAKTEN_PATH, STREET_TARGET } from './paths';

interface CardProps {
  person: Person;
  streets: StreetIndexEntry[];
  maps: ListItem[];
}

// One person: name, years, places with a parish map and the street's pictures, then documents and photos.
export function PersonCard({ person, streets, maps }: CardProps) {
  const base = `${SLAKTEN_PATH}/${encodeURIComponent(person.id)}`;
  useRestoreScroll(`${SLAKTEN_PATH.slice(1)}/${person.id}`);
  const attachments = person.attachments ?? [];
  const facts = [lifespan(person), person.relation].filter(Boolean).join(', ');

  return (
    <article>
      <h2>{person.name}</h2>
      {facts && <p className="meta">{facts}</p>}
      {person.note && <p className="description">{person.note}</p>}
      {person.places.length > 0 && (
        <section>
          <h3>{t('slakten.places')}</h3>
          <ul className="place-list">
            {person.places.map((place, at) => (
              <PlaceCard key={at} at={at} place={place} person={person} streets={streets} maps={maps} base={base} />
            ))}
          </ul>
        </section>
      )}
      {attachments.length > 0 && (
        <section>
          <h3>{t('slakten.attachments')}</h3>
          <ul className="attachment-list">
            {attachments.map((attachment) => (
              <AttachmentView key={attachment.file} attachment={attachment} />
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

function PlaceCard({ at, place, person, streets, maps, base }: { at: number; place: PersonPlace; base: string } & CardProps) {
  const range = yearRange(place.years) ?? lifeRange(person);
  const parishMap = parishMapsFor(maps, place.parish, range)[0];
  const street = findStreet(streets, place.street ?? place.address);
  const heading = [tOr(`slakten.kind.${place.kind}`, place.kind), place.years].filter(Boolean).join(', ');

  return (
    <li className="place-card">
      <p className="place-heading">{heading}</p>
      {place.parish && <p>{t('slakten.parish', { parish: place.parish })}</p>}
      {place.block && <p>{t('slakten.block', { block: place.block })}</p>}
      {(place.address ?? place.street) && <p>{t('slakten.address', { address: place.address ?? place.street ?? '' })}</p>}
      {place.sourceNote && <p className="meta">{t('slakten.sourceNote', { note: place.sourceNote })}</p>}
      {parishMap && (
        <ul className="map-list">
          <MapRow item={parishMap} base={base} segment={`${MAP_TARGET}${parishMap.id}`} />
        </ul>
      )}
      {street && (
        <a className="action-button link-button" href={`#${base}/${STREET_TARGET}${at}`}>
          {t('slakten.streetLink', { street: street.name })}
        </a>
      )}
    </li>
  );
}

// A photo is shown on the card; other files open in the browser's own viewer.
function AttachmentView({ attachment }: { attachment: Attachment }) {
  const state = useAttachment(attachment.file);
  const newTab = profile.features.externalLinksInNewTab ? '_blank' : undefined;
  const caption = attachment.caption && <p>{attachment.caption}</p>;
  const source = attachment.sourceNote && <p className="meta">{t('slakten.sourceNote', { note: attachment.sourceNote })}</p>;

  if (state.status === 'loading') return <li>{t('data.loading')}</li>;
  if (state.status === 'missing') {
    return (
      <li className="attachment">
        {caption}
        <p className="meta">{t('slakten.attachment.missing')}</p>
      </li>
    );
  }
  if (state.type.startsWith('image/')) {
    return (
      <li className="attachment">
        <img className="attachment-image" loading="lazy" src={state.url} alt={attachment.caption ?? ''} />
        {caption}
        {source}
      </li>
    );
  }
  return (
    <li className="attachment">
      {caption}
      <a className="action-button link-button" href={state.url} target={newTab} rel="noreferrer">
        {t('slakten.attachment.open', { kind: tOr(`slakten.attachment.${attachment.kind}`, attachment.kind) })}
      </a>
      {source}
    </li>
  );
}
