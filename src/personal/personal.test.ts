import { describe, expect, it } from 'vitest';
import maps from '../../public/data/kartor.json';
import streets from '../../public/data/gator/index.json';
import type { ListItem, StreetIndexEntry } from '../types';
import { isKept, keepDeceased, yearOf } from './living';
import {
  cityMapsFor,
  findStreet,
  isCityMap,
  parishMapsFor,
  streetName,
  streetOfPlace,
  yearRange,
} from './places';
import { filterPersons, lifeRange, lifespan, sortPersons } from './persons';
import { attachmentFiles, detectKind, parseFamily, parseImport, parsePlaces } from './validate';

const catalogue = maps as ListItem[];
const ids = (list: ListItem[]) => list.map((map) => map.id);

describe('living filter', () => {
  it('reads the first four-digit year', () => {
    expect(yearOf('2 mars 1885')).toBe(1885);
    expect(yearOf('1885-03-02')).toBe(1885);
    expect(yearOf('omkring 1885')).toBe(1885);
    expect(yearOf('')).toBeUndefined();
    expect(yearOf(undefined)).toBeUndefined();
  });

  it('keeps the dead and those born up to 1930, removes the rest', () => {
    expect(isKept({ born: '1885', died: '1950' })).toBe(true);
    expect(isKept({ born: '1930' })).toBe(true);
    expect(isKept({ born: '1931' })).toBe(false);
    expect(isKept({ born: '1950', died: '2001' })).toBe(true);
    expect(isKept({ born: '1950', died: ' ' })).toBe(false);
    expect(isKept({ died: '1900' })).toBe(false);
    // A death field without a year is not a death (GRIND 5, Måste 1).
    expect(isKept({ born: '1950', died: 'okänt' })).toBe(false);
    expect(isKept({ born: '1950', died: 'lever' })).toBe(false);
    expect(isKept({ born: '1950', died: '?' })).toBe(false);
    expect(isKept({ born: '1950', died: '3 maj 2001' })).toBe(true);
    expect(keepDeceased([{ born: '1880' }, { born: '1960' }, {}]).removed).toBe(2);
  });
});

describe('import files', () => {
  it('tells the two files apart', () => {
    expect(detectKind({ persons: [] })).toBe('family');
    expect(detectKind({ places: [] })).toBe('places');
    expect(detectKind([])).toBeUndefined();
    expect(parseImport({ hello: 1 })).toBeUndefined();
  });

  it('cleans a hand-filled family file and filters living persons', () => {
    const result = parseFamily({
      source: 'manual',
      persons: [
        {
          id: 'a',
          name: ' Anna ',
          born: '1880',
          died: '1950',
          places: [{ kind: 'bostad', parish: 'Katarina', years: '1905' }, { kind: 'bostad' }, 'x'],
          attachments: [{ file: 'bilagor/anna.jpg', kind: 'foto' }, { kind: 'foto' }],
        },
        { id: 'a', name: 'Anna igen', born: '1890', died: '1960' },
        { name: 'Bo', born: '1960' },
        { born: '1870' },
      ],
    });
    // Ids are always neutral numbers, never the file's own (they end up in a synced URL, GRIND 5 Bör 4).
    expect(result.file.persons.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(result.file.persons[0]?.name).toBe('Anna');
    expect(result.file.persons[0]?.places).toEqual([{ kind: 'bostad', parish: 'Katarina', years: '1905' }]);
    expect(result.file.persons[1]?.places).toEqual([]);
    expect(attachmentFiles(result.file)).toEqual(['anna.jpg']);
    expect(result.removed).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.file.source).toBe('manual');
  });

  it('cleans a places file', () => {
    const result = parsePlaces({ places: [{ id: 'hemma-hos-anna', name: 'Artillerigatan', years: '1952–1960' }, { kind: 'gata' }] });
    expect(result.file.places).toEqual([{ id: 'plats1', kind: 'gata', name: 'Artillerigatan', years: '1952–1960' }]);
    expect(result.skipped).toBe(1);
  });
});

describe('streets', () => {
  const index = streets as StreetIndexEntry[];

  it('strips house numbers and spells saints out', () => {
    expect(streetName('Artillerigatan 12 B')).toBe('Artillerigatan');
    expect(streetName('S:t Paulsgatan')).toBe('Sankt Paulsgatan');
  });

  it('finds the street of a place', () => {
    expect(streetOfPlace({ kind: 'adress', name: 'Götgatan 3' })).toBe('Götgatan');
    expect(streetOfPlace({ kind: 'kvarter', name: 'Kronoberg' })).toBeUndefined();
    expect(streetOfPlace({ kind: 'byggnad', name: 'Huset', street: 'Hornsgatan' })).toBe('Hornsgatan');
    expect(findStreet(index, 'Götgatan 3')?.slug).toBe('gotgatan');
    expect(findStreet(index, 'Gatan som inte finns')).toBeUndefined();
  });
});

describe('maps for a place', () => {
  it('reads year ranges', () => {
    expect(yearRange('1952–1960')).toEqual({ from: 1952, to: 1960 });
    expect(yearRange('1952-60')).toEqual({ from: 1952, to: 1960 });
    expect(yearRange('1905 till 1911')).toEqual({ from: 1905, to: 1911 });
    expect(yearRange('omkring 1890')).toEqual({ from: 1890, to: 1890 });
    expect(yearRange('')).toBeUndefined();
  });

  it('knows maps of the whole city from proposals and plots', () => {
    expect(isCityMap({ title: '1909 års karta över Stockholm' })).toBe(true);
    expect(isCityMap({ title: 'Stockholmskarta 1936' })).toBe(true);
    expect(isCityMap({ title: 'Förslag till ny sluss i Stockholm med överfartsvägar till Södermalm' })).toBe(false);
    expect(isCityMap({ title: 'Karta över Stockholms församlingar 1925' })).toBe(false);
  });

  it('picks up to three city maps close in time, oldest first', () => {
    const found = cityMapsFor(catalogue, yearRange('1905–1910'));
    expect(found.length).toBe(3);
    expect(found.every((map) => (map.year.from ?? 0) >= 1880 && (map.year.from ?? 0) <= 1935)).toBe(true);
    expect(ids(found)).toContain(31530); // 1909 års karta över Stockholm
    expect(cityMapsFor(catalogue, undefined)).toEqual([]);
  });

  it('finds Küsel parish maps by parish name and old spelling', () => {
    expect(ids(parishMapsFor(catalogue, 'Jakob', undefined))).toEqual([28703]);
    expect(ids(parishMapsFor(catalogue, 'Klara församling', undefined))).toEqual([28704]);
    expect(ids(parishMapsFor(catalogue, 'Adolf Fredrik', undefined))).toEqual([28709]);
    expect(ids(parishMapsFor(catalogue, 'Hedvig Eleonora', undefined))).toEqual([28708]);
    expect(ids(parishMapsFor(catalogue, 'Maria Magdalena', undefined))).toEqual([28799]);
    // Two Katarina maps: the one closest to the person's time comes first.
    expect(ids(parishMapsFor(catalogue, 'Katarina', yearRange('1850')))).toEqual([28795, 9869]);
    expect(ids(parishMapsFor(catalogue, 'Kungsholm', undefined))).toEqual([28706]);
    // Gamla stan has two district maps (Brolin 1771, Küsel 1848): the one closest in time comes first.
    expect(ids(parishMapsFor(catalogue, 'Storkyrkoförsamlingen', yearRange('1850')))).toEqual([10198, 9735]);
    expect(ids(parishMapsFor(catalogue, 'Storkyrkan', yearRange('1770')))).toEqual([9735, 10198]);
    expect(parishMapsFor(catalogue, 'Okänd', undefined)).toEqual([]);
  });
});

describe('person list', () => {
  const person = (name: string, born?: string, died?: string, relation?: string) => ({ id: name, name, born, died, relation, places: [] });
  const list = [person('Bo Ek', '1890', '1960'), person('Anna Ek', '1880', '1950', 'farmor'), person('Utan år')];

  it('sorts oldest first, persons without a year last', () => {
    expect(sortPersons(list).map((p) => p.name)).toEqual(['Anna Ek', 'Bo Ek', 'Utan år']);
  });

  it('finds persons by every word of the query, in name or relation', () => {
    expect(filterPersons(list, 'ek').length).toBe(2);
    expect(filterPersons(list, 'ANNA ek').map((p) => p.name)).toEqual(['Anna Ek']);
    expect(filterPersons(list, 'farmor').map((p) => p.name)).toEqual(['Anna Ek']);
    expect(filterPersons(list, '  ').length).toBe(3);
    expect(filterPersons(list, 'xyz')).toEqual([]);
  });

  it('writes the life span and range', () => {
    expect(lifespan({ born: '1880', died: '1950' })).toBe('1880–1950');
    expect(lifespan({ born: '1880' })).toBe('1880–');
    expect(lifespan({})).toBe('');
    expect(lifeRange({ born: '2 mars 1880', died: '1950' })).toEqual({ from: 1880, to: 1950 });
    expect(lifeRange({})).toBeUndefined();
  });
});
