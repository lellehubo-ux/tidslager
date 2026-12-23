import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { areasOf } from './areas.mjs';
import { buildCatalogue } from './catalogue.mjs';
import { safeUrl, toItem } from './item.mjs';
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
  it('keeps a leading name word as part of the street', () => {
    expect([...streetsOf(post({ titel: 'Birger Jarlsgatan 12' })).keys()]).toEqual(['birger-jarlsgatan']);
    expect([...streetsOf(post({ titel: 'Stora Nygatan och Lilla Nygatan' })).keys()]).toEqual(['stora-nygatan', 'lilla-nygatan']);
    expect([...streetsOf(post({ titel: 'Norra Bantorget' })).keys()]).toEqual(['norra-bantorget']);
    expect([...streetsOf(post({ titel: 'S:t Paulsgatan' })).values()]).toEqual(['Sankt Paulsgatan']);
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

describe('toItem', () => {
  const raw = { id: 27670, typ: 'Karta', titel: 'x', tid: '1729', skapad: '', huvudfil: 'https://x.se/1729nr_ordning.jpg', bild: '', plats_kvarter: [], plats_ovriga: [], sokord: [], beskrivning: '' };
  it('marks a dead main file instead of trusting the file extension', () => {
    const item = toItem(raw, { probe: { 27670: { status: 404, contentType: '' } } });
    expect(item.fullKind).toBe('unknown');
    expect(item.fullDead).toBe(true);
  });
  it('sets zoom as a bare file name only for maps that have a rendered image', () => {
    expect(toItem(raw, { zoomIds: new Set([27670]) }).zoom).toBe('27670.jpg');
    expect(toItem(raw, { zoomIds: new Set([1]) }).zoom).toBeUndefined();
    expect(toItem({ ...raw, typ: 'Foto' }, { zoomIds: new Set([27670]) }).zoom).toBeUndefined();
  });
  it('carries map pins only for maps that have real ones', () => {
    const pins = { 27670: { status: 200, pins: [{ lat: 59.32, lon: 18.07 }] }, 2: { status: 200, pins: [] } };
    expect(toItem(raw, { mapPins: pins }).pins).toEqual([{ lat: 59.32, lon: 18.07 }]);
    expect(toItem({ ...raw, id: 2 }, { mapPins: pins }).pins).toBeUndefined();
    expect(toItem({ ...raw, typ: 'Foto' }, { mapPins: pins }).pins).toBeUndefined();
  });
  it('uses the probed content type for a live file', () => {
    const item = toItem(raw, { probe: { 27670: { status: 200, contentType: 'image/jpeg', bytes: 5 } } });
    expect(item).toMatchObject({ fullKind: 'image', fullBytes: 5 });
    expect(item.fullDead).toBeUndefined();
  });
});

describe('areasOf', () => {
  it('matches whole words, also after å/ä/ö boundaries, in any of the five fields', () => {
    expect(areasOf(post({ beskrivning: 'Bilden är tagen på Östermalm.' }))).toEqual(['ostermalm']);
    expect(areasOf(post({ plats_ovriga: ['Slussen'] }))).toEqual(['sodermalm']);
    expect(areasOf(post({ sokord: ['Riddarholm'], titel: 'Hötorget' }))).toEqual(['gamla-stan', 'city']);
  });
  it('takes definite forms, genitives and compounds of place names', () => {
    expect(areasOf(post({ titel: 'Riddarholmen' }))).toEqual(['gamla-stan']);
    expect(areasOf(post({ titel: 'Ladugårdslandet' }))).toEqual(['ostermalm']);
    expect(areasOf(post({ titel: 'Södermalmsgatan' }))).toEqual(['sodermalm']);
    expect(areasOf(post({ beskrivning: 'Östermalms saluhall' }))).toEqual(['ostermalm']);
  });
  it('does not match place names that only end a longer word', () => {
    expect(areasOf(post({ titel: 'Nyöstermalm' }))).toEqual([]);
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
  it('merges the Påhlman, Bentzer and Hanzon variants from GRIND 4 into one person each', () => {
    const upphov = [
      ...Array(119).fill('Påhlman, August Emanuel (1880-1947)'),
      'Påhlman, August Emanuel (1880-1947), Hanzon, Nils (1884-1966), Hellberg, Henning (1861-1934), N. O. Olsson',
      ...Array(6).fill('Påhlman, August Emanuel (1880-1947), Hanzon, Nils (1884-1966), Stockholms stadsingenjörskontor'),
      'Påhlman, August Emanuel (1880-1947), Hanzon, Nils (1884-1966)',
      ...Array(13).fill('Påhlman, August Emanuel (1880-1947), Hellberg, Henning (1861-1934)'),
      ...Array(3).fill('Påhlman, August Emanuel (1880-1947), Långström, Carl Rickard (1899-1984)'),
      'Påhlman, August Emanuel (1880-1947), Nils Hanzon, Hellberg, Henning (1861-1934), N. O. Olsson',
      'Hellberg, H., Påhlman, A.E',
      'Nils Hanzon, Påhlman, A.E',
      ...Array(14).fill('Alfred Bentzer (1856-1915)'),
      ...Array(10).fill('Bentzer, Alfred'),
      ...Array(2).fill('Topografiska corpsen, Alfred Bentzer (1856-1915)'),
    ];
    const makers = buildMakers(upphov.map((text, i) => ({ id: i + 1, upphov: text })));
    const named = (name: string) => makers.filter((m) => m.name === name);
    expect(named('August Emanuel Påhlman')).toHaveLength(1);
    expect(named('August Emanuel Påhlman')[0].mapIds).toHaveLength(146);
    expect(named('Alfred Bentzer')).toHaveLength(1);
    expect(named('Alfred Bentzer')[0].mapIds).toHaveLength(26);
    expect(named('Nils Hanzon')).toHaveLength(1);
    expect(makers.some((m) => /Topografiska corpsen/.test(m.name) && m.kind === 'person')).toBe(false);
    expect(makers.filter((m) => /Alfred Bentzer/.test(m.name))).toHaveLength(1);
  });
  it('does not call people, newspapers or typos authorities', () => {
    const makers = buildMakers(
      [
        'von der Burg, Hieronymus (1730-1811), Burg (Junior), Hieron von der',
        'Heinrich Thomé',
        'S. Leczinsky',
        'Dahlgren',
        'Werner von Rosenfeldt',
        'N. O. Olsson',
        'Brodin, Rudolf, Dahlman, C. E.',
        'Jansson, Konrad, Essen, Thure',
        'Råberg, Lefrén, J.P',
        'Bengtsson, Lars, Stockholms stadsmuseum',
        'Stockholmstidningen',
        'Stockholms adresskalender',
        'Dahlbäck, Göran (f. 1941)',
        'Mentzer, Thure von (1807-1892',
      ].map((text, i) => ({ id: i + 1, upphov: text })),
    );
    const institutions = makers.filter((m) => m.kind === 'institution').map((m) => m.name);
    expect(institutions.sort()).toEqual(['Stockholms adresskalender', 'Stockholms stadsmuseum', 'Stockholmstidningen']);
    expect(makers.find((m) => m.name === 'Göran Dahlbäck')).toMatchObject({ kind: 'person' });
    expect(makers.find((m) => m.name === 'Göran Dahlbäck')?.lived).toBeUndefined();
    expect(makers.find((m) => m.name === 'Thure von Mentzer')).toMatchObject({ lived: '1807–1892' });
    expect(makers.find((m) => m.name === 'Hieron von der Burg (Junior)')).toMatchObject({ kind: 'person' });
  });
  it('treats offices as institutions and skips "Okänd"', () => {
    expect(normaliseCreator('Stadsingenjörskontoret, Stockholms stad')?.kind).toBe('institution');
    expect(normaliseCreator('Okänd')).toBeNull();
  });
});

describe.skipIf(!existsSync(rawPath))('real data (data/raw/poster.jsonl)', () => {
  // Read in beforeAll: the describe factory also runs on machines without the 66 MB raw file.
  let posts: Array<{ id: number }> = [];
  let catalogue: ReturnType<typeof buildCatalogue>;
  beforeAll(() => {
    posts = readFileSync(rawPath, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
    catalogue = buildCatalogue(posts as never);
  });

  it('has 476 maps', () => {
    expect(catalogue.maps).toHaveLength(476);
  });
  it('reproduces the street control numbers (2026-11-15, Unicode whole words)', () => {
    const count = (slug: string) => catalogue.streetPosts.get(slug);
    expect(count('valhallavagen')).toBe(326);
    expect(count('artillerigatan')).toBe(160);
    expect(count('eriksbergsgatan')).toBe(34);
    expect(count('kattgrand')).toBe(9);
    expect(count('baltgatan')).toBe(1);
    expect(count('lilla-baltgatan')).toBe(1);
  });
  it('Bältgatan is post 26744, Lilla Bältgatan is 33237, never Storabältgatan', () => {
    const idsOf = (slug: string) => posts.filter((p) => streetsOf(p).has(slug)).map((p) => p.id).sort((a, b) => a - b);
    const ids = [...idsOf('baltgatan'), ...idsOf('lilla-baltgatan')];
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
