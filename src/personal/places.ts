// Links private places to the public catalogue: street albums, maps of the whole city from the time,
// and parish maps (Küsel 1847–52 and others whose title names the parish). Pure functions, no private data stored.
import type { ListItem, MyPlace, StreetIndexEntry } from '../types';

const ASCII: Record<string, string> = { å: 'a', ä: 'a', ö: 'o', é: 'e', ü: 'u', è: 'e' };

// Same slug as scripts/lib/streets.mjs (checked by scripts/lib/streets-slug.test.ts).
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[åäöéüè]/g, (ch) => ASCII[ch] ?? ch)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// "S:t Paulsgatan 12 B" -> "Sankt Paulsgatan": the catalogue spells saints out and has no house numbers.
export function streetName(name: string): string {
  return name
    .trim()
    .replace(/^S:ta?\s+/i, 'Sankt ')
    .replace(/\s+\d+\s*[a-zA-Z]?$/, '')
    .trim();
}

// The street a private place points at, if any. Kvarter and buildings have no street unless one is given.
export function streetOfPlace(place: Pick<MyPlace, 'kind' | 'name' | 'street'>): string | undefined {
  if (place.street) return streetName(place.street);
  return place.kind === 'gata' || place.kind === 'adress' ? streetName(place.name) : undefined;
}

// The catalogue entry for a street name, following aliases (e.g. an old name pointing at today's street).
export function findStreet(index: StreetIndexEntry[], name: string | undefined): StreetIndexEntry | undefined {
  if (!name) return undefined;
  const slug = slugify(streetName(name));
  const entry = index.find((e) => e.slug === slug);
  if (entry?.aliasOf) return index.find((e) => e.slug === entry.aliasOf) ?? entry;
  return entry;
}

export interface YearRange {
  from: number;
  to: number;
}

// "1952–1960", "1952-60", "1952", "omkring 1890" -> a year range. Two-digit ends count within the century.
export function yearRange(text: string | undefined): YearRange | undefined {
  const match = text?.match(/(?<!\d)(\d{4})(?!\d)(?:\s*(?:[-–]|till)\s*(\d{2,4})(?!\d))?/);
  if (!match) return undefined;
  const from = Number(match[1]);
  let to = from;
  if (match[2]) {
    to = match[2].length === 4 ? Number(match[2]) : Math.floor(from / 100) * 100 + Number(match[2]);
    if (to < from) to = from;
  }
  return { from, to };
}

// Maps of the whole city, by title: "1909 års karta över Stockholm", "Stockholmskarta 1936", "Plan af Stockholm".
const CITY_MAP = /(års karta över stockholm(?!s? ?trakten)|stockholmskarta|karta över (hela )?stockholm|plan (af|över|öfver) stockholm|plan och läge af stockholm|vägvisare (i|inom|över) stockholm|stockholms stad med|stockholms stad i)/i;
const NOT_CITY_MAP = /(förslag|utställning|slakthus|kälkåkning|församlingar|city|panorama)/i;

export function isCityMap(map: Pick<ListItem, 'title'>): boolean {
  return CITY_MAP.test(map.title) && !NOT_CITY_MAP.test(map.title);
}

// Distance in years from a map to a range; 0 when the map's time overlaps it.
function distance(map: Pick<ListItem, 'year'>, range: YearRange): number {
  const from = map.year.from;
  if (from === null) return Infinity;
  const to = map.year.to ?? from;
  if (to < range.from) return range.from - to;
  if (from > range.to) return from - range.to;
  return 0;
}

export const MAPS_FROM_THE_TIME = 3;
export const MAX_YEARS_AWAY = 25;

// Up to three city maps closest in time, oldest first. Nothing when the place has no years.
export function cityMapsFor<T extends Pick<ListItem, 'title' | 'year'>>(maps: T[], range: YearRange | undefined): T[] {
  if (!range) return [];
  return maps
    .filter(isCityMap)
    .map((map) => ({ map, away: distance(map, range) }))
    .filter(({ away }) => away <= MAX_YEARS_AWAY)
    .sort((a, b) => a.away - b.away)
    .slice(0, MAPS_FROM_THE_TIME)
    .map(({ map }) => map)
    .sort((a, b) => (a.year.from ?? 0) - (b.year.from ?? 0));
}

// Old and new spellings of parish names meet here: Jacob/Jakob, Clara/Klara, Catharina/Katarina, S:t/Sankt.
export function normalizeParish(name: string): string {
  // "Storkyrkoförsamlingen" and "Katarina församling" both end up as the bare parish name.
  return spelling(name)
    .replace(/församlingen$/, '')
    .replace(/\s+(församling|förs\.?)$/, '')
    .trim();
}

// Spelling only, for map titles (keeps "församling").
function spelling(text: string): string {
  return text
    .toLowerCase()
    .replace(/(?<![\p{L}\p{N}])(s:ta?|sankta?)\s+/gu, '')
    .replace(/th/g, 't')
    .replace(/ph/g, 'f')
    .replace(/c/g, 'k')
    .replace(/w/g, 'v')
    .replace(/\s+/g, ' ')
    .trim();
}

// Parishes whose Küsel map is titled by the district or an older parish name instead (BESLUT 2026-12-13).
// Matched only as "års karta över <name>", so ordinary maps that mention the district are not taken.
const PARISH_DISTRICTS: Record<string, string[]> = {
  'maria magdalena': ['maria församling'],
  'hedvig eleonora': ['ladugårdslandet'],
  'ulrika eleonora': ['kungsholmen'],
  kungsholm: ['kungsholmen'],
  storkyrko: ['gamla stan'],
  storkyrkan: ['gamla stan'],
  nikolai: ['gamla stan'],
};

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Parish maps: titles that name the parish with "församling" ("Jacob församling", "Adolf Fredriks församling"),
// or the parish's district map. The closest in time comes first.
export function parishMapsFor<T extends Pick<ListItem, 'title' | 'year'>>(
  maps: T[],
  parish: string | undefined,
  range: YearRange | undefined,
): T[] {
  if (!parish) return [];
  const wanted = normalizeParish(parish);
  if (!wanted) return [];
  const patterns = [
    new RegExp(`(?<![\\p{L}\\p{N}])${escape(wanted)}s? församling(?![\\p{L}])`, 'u'),
    ...(PARISH_DISTRICTS[wanted] ?? []).map(
      (district) => new RegExp(`års karta över ${escape(spelling(district))}(?![\\p{L}])`, 'u'),
    ),
  ];
  const found = maps.filter((map) => {
    const title = spelling(map.title);
    return patterns.some((pattern) => pattern.test(title));
  });
  if (!range) return found;
  return [...found].sort((a, b) => distance(a, range) - distance(b, range));
}
