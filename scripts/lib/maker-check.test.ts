import { describe, expect, it } from 'vitest';
import { checkMakerText } from './maker-check.mjs';

const url = (id: number) => `https://stockholmskallan.stockholm.se/post/${id}`;
const map = (id: number, from: number, to: number) => ({
  id,
  title: `Karta över Södermalm ${id}`,
  year: { from, to, label: `${from} till ${to}` },
  creator: 'Bentzer, Alfred (1856-1915)',
  institution: 'Stadsarkivet',
  sourceUrl: url(id),
});
const mapsById = new Map([map(1, 1899, 1903), map(2, 1905, 1909)].map((m) => [m.id, m]));
const maker = { slug: 'alfred-bentzer', name: 'Alfred Bentzer', variants: [], lived: '1856–1915', mapIds: [1, 2] };
const text = (body: string, sourceUrls = [url(1)]) => ({ slug: 'alfred-bentzer', text: body, sourceUrls });

describe('checkMakerText', () => {
  it('passes a text built from the maker and the maps', () => {
    const body = 'Alfred Bentzer (1856–1915) står som upphov till 2 kartor över Södermalm, daterade mellan 1899 och 1909.';
    expect(checkMakerText(text(body), maker, mapsById)).toEqual([]);
  });

  it('flags numbers and names that are not in the maps', () => {
    const problems = checkMakerText(text('Alfred Bentzer ritade 1920 en karta över Kungsholmen.'), maker, mapsById);
    expect(problems).toContain('talet 1920 finns inte i kartmakarens kartor');
    expect(problems).toContain('ordet "Kungsholmen" finns inte i kartmakarens kartor');
  });

  it('flags source links to other makers and a missing maker', () => {
    expect(checkMakerText(text('Alfred Bentzer.', [url(9)]), maker, mapsById)).toContain(
      `${url(9)} är inte en av kartmakarens kartor`,
    );
    expect(checkMakerText(text('Text.'), undefined, mapsById)).toEqual(['kartmakaren alfred-bentzer finns inte i kartmakare.json']);
  });
});
