// Turns the model's streamed text into what the screen shows: paragraphs with numbered source marks, section
// headings, and the follow-up questions after the [[FÖRSLAG]] marker (server/chat/src/prompt.js).

export const SUGGESTIONS_MARKER = '[[FÖRSLAG]]';
const HEADINGS = ['Ur Stockholmskällan', 'Från webben'];
const MAX_SUGGESTIONS = 3;

export interface CatalogueSource {
  id: number;
  title: string;
  tid: string;
  creator?: string;
  institution?: string;
  licence?: string;
  sourceUrl: string;
  appPath?: string;
}

export interface WebSource {
  url: string;
  title: string;
}

export type Piece = { text: string } | { ref: number; id: number };
export type Line = { heading: string } | { pieces: Piece[] };

// Rule 7: no long dash in what the app shows; a stray Markdown star or hash is dropped.
const LONG_DASH = new RegExp(String.fromCharCode(0x2014), 'g');
const EN_DASH = String.fromCharCode(0x2013);
const tidy = (text: string): string => text.replace(LONG_DASH, EN_DASH).replace(/\*\*/g, '').replace(/^#+\s*/, '');

/** Body and follow-up questions. While streaming, a half-written marker at the end is hidden too. */
export function splitAnswer(text: string): { body: string; suggestions: string[] } {
  const at = text.indexOf(SUGGESTIONS_MARKER);
  if (at === -1) return { body: hidePartialMarker(text).trimEnd(), suggestions: [] };
  const suggestions = text
    .slice(at + SUGGESTIONS_MARKER.length)
    .split('\n')
    .map((line) => tidy(line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()))
    .filter((line) => line.length > 2 && line.length <= 160)
    .slice(0, MAX_SUGGESTIONS);
  return { body: text.slice(0, at).trimEnd(), suggestions };
}

function hidePartialMarker(text: string): string {
  for (let n = Math.min(SUGGESTIONS_MARKER.length - 1, text.length); n > 0; n -= 1) {
    if (text.endsWith(SUGGESTIONS_MARKER.slice(0, n))) return text.slice(0, -n);
  }
  return text;
}

/** Catalogue sources in the order the answer first cites them; ids the answer never cites are left out. */
export function citedSources(body: string, sources: CatalogueSource[]): CatalogueSource[] {
  const byId = new Map(sources.map((s) => [s.id, s]));
  const out: CatalogueSource[] = [];
  for (const m of body.matchAll(/\[k:(\d+)\]/g)) {
    const source = byId.get(Number(m[1]));
    if (source && !out.includes(source)) out.push(source);
  }
  return out;
}

/** Lines of the body with [k:id] marks turned into numbered references. Marks for unknown ids are dropped. */
export function linesOf(body: string, cited: CatalogueSource[]): Line[] {
  const number = new Map(cited.map((s, i) => [s.id, i + 1]));
  const lines: Line[] = [];
  for (const raw of body.split('\n')) {
    const line = tidy(raw.trim());
    if (!line) continue;
    const heading = HEADINGS.find((h) => line.replace(/:$/, '') === h);
    if (heading) {
      lines.push({ heading });
      continue;
    }
    const pieces: Piece[] = [];
    let last = 0;
    for (const m of line.matchAll(/\s?\[k:(\d+)\]/g)) {
      if (m.index > last) pieces.push({ text: line.slice(last, m.index) });
      const id = Number(m[1]);
      const ref = number.get(id);
      if (ref !== undefined) pieces.push({ ref, id });
      last = m.index + m[0].length;
    }
    if (last < line.length) pieces.push({ text: line.slice(last) });
    lines.push({ pieces });
  }
  return lines;
}
