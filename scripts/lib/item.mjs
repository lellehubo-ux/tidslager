// RawPost -> Item (docs/types.ts) plus the detail fields shown on a post's own page.
import { parseYear } from './parse-year.mjs';
import { areasOf } from './areas.mjs';
import { streetsOf } from './streets.mjs';

/** Types that appear in omraden/* and gator/* (only posts that have an image). */
export const IMAGE_TYPES = new Set(['Karta', 'Foto', 'Bildkonst', 'Ritning']);

/** encodeURI that is safe on partly encoded URLs: the raw data mixes "%c3%a5" and bare spaces. */
export function safeUrl(url) {
  if (!url) return '';
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return encodeURI(url); // malformed % sequence: encode as-is
  }
}

function fullKind(url) {
  if (/\.pdf($|\?)/i.test(url)) return 'pdf';
  if (/\.(jpe?g|png|gif|webp|tiff?)($|\?)/i.test(url)) return 'image';
  return 'unknown';
}

/**
 * @param {import('../../docs/types').RawPost} post
 * @param {{ probe?: Record<string, { bytes?: number, contentType?: string, status?: number }> }} [options]
 */
export function toItem(post, { probe = {}, zoomIds = new Set(), mapPins = {} } = {}) {
  const full = safeUrl(post.huvudfil);
  const probed = probe[post.id];
  const kindFromProbe = probed?.contentType
    ? probed.contentType.includes('pdf')
      ? 'pdf'
      : probed.contentType.startsWith('image/')
        ? 'image'
        : 'unknown'
    : null;
  // A probed file that does not answer 200 is dead: never offer "open original", skip it in step 1b.
  const dead = probed !== undefined && probed.status !== 200;
  const year = parseYear(post.tid, post.skapad);
  const made = post.typ === 'Karta' ? parseYear(post.skapad).from : null;
  return {
    id: post.id,
    type: post.typ,
    title: post.titel,
    year,
    // Maps only, and only when `skapad` gives another year than `tid`: a later copy or reconstruction.
    // Kartdetektiven leaves out maps made long after the year they show (BESLUT 2026-12-25).
    ...(made !== null && made !== year.from ? { made } : {}),
    creator: post.upphov,
    institution: post.institution,
    objectId: post.objekt_id,
    licence: post.licens,
    description: post.beskrivning,
    thumb: safeUrl(post.bild),
    // File name only; the host base URL lives in src/ so hosting can change without regenerating.
    ...(post.typ === 'Karta' && zoomIds.has(post.id) ? { zoom: `${post.id}.jpg` } : {}),
    full,
    fullKind: dead ? 'unknown' : (kindFromProbe ?? fullKind(full)),
    ...(dead ? { fullDead: true } : {}),
    ...(probed?.bytes ? { fullBytes: probed.bytes } : {}),
    alt: post.bild_alt,
    sourceUrl: post.url,
    // Approximate positions from Stockholmskällan's map (scripts/fetch-mappins.mjs), maps only.
    ...(post.typ === 'Karta' && mapPins[post.id]?.pins?.length ? { pins: mapPins[post.id].pins } : {}),
    areas: areasOf(post),
    streets: [...streetsOf(post).keys()],
    blocks: post.plats_kvarter ?? [],
  };
}

/** Item without description, for list files. */
export function toListItem(item) {
  const { description: _description, ...rest } = item;
  return rest;
}

/** Fields only the post's own file carries (citation rule, rights, documents). */
export function toDetail(post, item) {
  return {
    ...item,
    citation: post.kallhanvisning,
    rights: post.rattigheter,
    licenceText: post.licens_text,
    documents: (post.dokument ?? []).map((doc) => ({ url: safeUrl(doc.url), name: doc.name ?? doc.namn })),
    keywords: post.sokord ?? [],
    places: post.plats_ovriga ?? [],
    madeAt: post.skapad,
    publishedBy: post.utgiven_av,
    updated: post.uppdaterad,
  };
}
