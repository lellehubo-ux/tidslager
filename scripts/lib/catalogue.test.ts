import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { areasOf } from './areas.mjs';
import { buildCatalogue } from './catalogue.mjs';
import { safeUrl } from './item.mjs';
import { buildMakers, normaliseCreator, splitCreators } from './makers.mjs';
import { slugify, streetsOf } from './streets.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const rawPath = join(root, 'data/raw/poster.jsonl');
const dataDir = join(root, 'public/data');

const post = (extra: Record<string, unknown>) => ({
  id: 1, titel: '', beskrivning: '', sokord: [], plats_kvarter: [], plats_ovriga: [], ...extra,
});

describe('streetsOf', () => {
  it('keeps Bältgatan and Storabältgatan apart', () => {
    expect([...streetsOf(post({ titel: 'Storabältgatan 3' })).keys()]).toEqual(['storabaltgatan']);
    expect([...streetsOf(post({ titel: 'Bältgatan 6 närmast och 4' })).keys()]).toEqual(['baltgatan']);
  });
  it('accepts a genitive -s and keeps the nominative name', () => {
    expect([...streetsOf(post({ beskrivning: 'i Valhallavägens allé' })).values()]).toEqual(['Valhallavägen']);
  });
  it('ignores generic planning words and lower-case words', () => {
    expect(streetsOf(post({ titel: 'Detaljplan för kvarteret, en plan och en bron' })).size).toBe(0);
  });
  it('makes ascii slugs', () => {
    expect(slugify('Brännkyrkagatan')).toBe('brannkyrkagatan');
    expect(slugify('Östermalmsgatan')).toBe('ostermalmsgatan');
  });
});

describe('safeUrl', () => {
  it('encodes bare spaces and leaves existing escapes alone', () => {
    expect(safeUrl('https://x.se/a b.pdf')).toBe('https://x.se/a%20b.pdf');
    expect(safeUrl('https://x.se/Sp%c3%a5rv%c3%a4g-%20och.jpg')).toBe('https://x.se/Sp%C3%A5rv%C3%A4g-%20och.jpg');
    expect(safeUrl(safeUrl('https://x.se/å ä.jpg'))).toBe('https://x.se/%C3%A5%20%C3%A4.jpg');
    expect(safeUrl('')).toBe('');
  });
});

describe('areasOf', () => {
  it('matches whole words, also after å/ä/ö boundaries, in any of the five fields', () => {
    expect(areasOf(post({ beskrivning: 'Bilden är tagen på Östermalm.' }))).toEqual(['ostermalm']);
    expect(areasOf(post({ plats_ovriga: ['Slussen'] }))).toEqual(['sodermalm']);
    expect(areasOf(post({ sokord: ['Riddarholm'], titel: 'Hötorget' }))).toEqual(['gamla-stan', 'city']);
  });
  it('does not match inside longer words', () => {
    expect(areasOf(post({ titel: 'Södermalmsgatan' }))).toEqual([]);
  });
});

describe('makers', () => {
  it('splits creators after a closing parenthesis only', () => {
    expect(splitCreators('Lundgren, Alfred Rudolf (1852-1929), Markman, Herman (1856-1917)')).toEqual([
      'Lundgren, Alfred Rudolf (1852-1929)',
      'Markman, Herman (1856-1917)',
    ]);
    expect(splitCreators('Stadsbyggnadskontoret, stadsmätningsavdelningen, Stockholms stad')).toHaveLength(1);
  });
  it('merges name variants into one person', () => {
    const makers = buildMakers([
      { id: 1, upphov: 'Alfred Bentzer (1856-1915)' },
      { id: 2, upphov: 'Bentzer, Alfred' },
    ]);
    expect(makers).toHaveLength(1);
    expect(makers[0]).toMatchObject({ name: 'Alfred Bentzer', kind: 'person', lived: '1856–1915', mapIds: [1, 2] });
  });
  it('treats offices as institutions and skips "Okänd"', () => {
    expect(normaliseCreator('Stadsingenjörskontoret, Stockholms stad')?.kind).toBe('institution');
    expect(normaliseCreator('Okänd')).toBeNull();
  });
});

describe.skipIf(!existsSync(rawPath))('real data (data/raw/poster.jsonl)', () => {
  const posts = readFileSync(rawPath, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const catalogue = buildCatalogue(posts);

  it('has 476 maps', () => {
    expect(catalogue.maps).toHaveLength(476);
  });
  it('reproduces the street control numbers (2026-11-15, Unicode whole words)', () => {
    const count = (slug: string) => catalogue.streetPosts.get(slug);
    expect(count('valhallavagen')).toBe(326);
    expect(count('artillerigatan')).toBe(160);
    expect(count('eriksbergsgatan')).toBe(34);
    expect(count('kattgrand')).toBe(9);
    expect(count('baltgatan')).toBe(2);
  });
  it('Bältgatan is exactly posts 26744 and 33237, never Storabältgatan', () => {
    const ids = posts.filter((p) => streetsOf(p).has('baltgatan')).map((p) => p.id).sort((a, b) => a - b);
    expect(ids).toEqual([26744, 33237]);
    expect(ids).not.toContain(7552);
    expect(ids).not.toContain(7574);
  });
  it('every item links only to streets that have a file', () => {
    const slugs = new Set(catalogue.streetIndex.map((s) => s.slug));
    for (const { item } of catalogue.items) for (const slug of item.streets) expect(slugs.has(slug)).toBe(true);
  });
});

// Run `npm run build:data` first; skipped when the catalogue has not been generated.
describe.skipIf(!existsSync(join(dataDir, 'kartor.json')))('generated public/data', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

  it('has no file over 500 KB', () => {
    const tooBig = files(dataDir).filter((file) => statSync(file).size > 500 * 1024);
    expect(tooBig).toEqual([]);
  });
  it('has the index files that the service worker precaches', () => {
    for (const name of ['kartor.json', 'kartmakare.json', 'gator/index.json', 'omraden/city/index.json']) {
      expect(existsSync(join(dataDir, name))).toBe(true);
    }
  });
  it('references only files that exist', () => {
    const index = JSON.parse(readFileSync(join(dataDir, 'omraden/sodermalm/index.json'), 'utf8'));
    for (const decade of index.decades) {
      for (const file of decade.files) expect(existsSync(join(dataDir, 'omraden/sodermalm', file))).toBe(true);
    }
  });
});
