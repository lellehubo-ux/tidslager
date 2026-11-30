// Map makers from the `upphov` field of maps. Persons ("Surname, Given (1856-1915)") get own pages,
// institutions are collected on "Kartverk och kontor" (MapMaker.kind). Variants of one name are merged.
import { ALIASES, PART_OVERRIDES } from './maker-aliases.mjs';
import { slugify } from './streets.mjs';

const ORG_WORDS = /kontor|avdelning|corps|anstalt|institut|förvaltning|stad\b|stads|spårvägar|lokaltrafik|trafik|verk\b|nämnd|styrelse|museet|arkivet|byrå|kommun|lantmäteri|tidning|kalender|elever|utskott|kommitt|museum|gymnasium|ASEA/i;
const YEARS = /\s*\((\d{3,4})\s*[-–]\s*(\d{3,4})\)\s*$/;

/** Splits "A (1880-1947), B (1861-1934)" into one string per creator. */
export function splitCreators(upphov) {
  return String(upphov ?? '')
    .split(/(?<=\))\s*,\s*/)
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap((part) => PART_OVERRIDES[part] ?? [part])
    .map((part) => ALIASES[part] ?? part);
}

function personName(raw) {
  // "Bentzer, Alfred" -> "Alfred Bentzer"
  const match = raw.match(/^([^,]+),\s*([^,]+)$/);
  return match ? `${match[2].trim()} ${match[1].trim()}` : raw;
}

/** @returns {{ key: string, name: string, kind: 'person' | 'institution', lived?: string } | null} */
export function normaliseCreator(raw) {
  const text = raw.trim();
  if (!text || /^okän[dt]/i.test(text)) return null;
  const years = text.match(YEARS);
  // "(f. 1941)" says when a living person was born; it is not part of the name and not a lifespan.
  const bare = text.replace(YEARS, '').replace(/\s*\(f\.\s*\d{3,4}\)\s*$/, '').trim();
  // Default is person: only a name with an organisation word is an institution. A wrong person is harmless
  // (persons with under 3 maps get no page), a wrong institution would be shown as a map authority.
  const isPerson = Boolean(years) || !ORG_WORDS.test(bare);
  if (!isPerson) return { key: bare.toLowerCase().replace(/\s+/g, ' '), name: bare, kind: 'institution' };
  const name = personName(bare);
  return {
    key: name.toLowerCase().replace(/\s+/g, ' '),
    name,
    kind: 'person',
    ...(years ? { lived: `${years[1]}–${years[2]}` } : {}),
  };
}

/**
 * @param {Array<{ id: number, upphov: string }>} maps
 * @returns {import('../../docs/types').MapMaker[]}
 */
export function buildMakers(maps) {
  const byKey = new Map();
  for (const map of maps) {
    for (const part of splitCreators(map.upphov)) {
      const creator = normaliseCreator(part);
      if (!creator) continue;
      const entry = byKey.get(creator.key) ?? { ...creator, variants: new Set(), mapIds: new Set() };
      entry.variants.add(map.upphov.trim());
      entry.mapIds.add(map.id);
      if (creator.lived && !entry.lived) entry.lived = creator.lived;
      byKey.set(creator.key, entry);
    }
  }
  const makers = [...byKey.values()].map((entry) => ({
    slug: slugify(entry.name),
    name: entry.name,
    kind: entry.kind,
    variants: [...entry.variants].sort(),
    ...(entry.lived ? { lived: entry.lived } : {}),
    mapIds: [...entry.mapIds].sort((a, b) => a - b),
  }));
  return makers.sort((a, b) => b.mapIds.length - a.mapIds.length || a.name.localeCompare(b.name, 'sv'));
}
