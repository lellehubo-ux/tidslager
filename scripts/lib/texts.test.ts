import { describe, expect, it } from 'vitest';
import { TEXT_BUCKET_SIZE as CLIENT_BUCKET_SIZE, textPath } from '../../src/texter/textStore';
import { TEXT_BUCKET_SIZE, buildTexts, hasText, placesOf, textBucket, toTextEntry } from './texts.mjs';

const post = (over: Record<string, unknown> = {}) => ({
  id: 1234,
  typ: 'Foto',
  bild: 'https://stockholmskallan.stockholm.se/skblobs/3e/3ed4.jpg',
  licens: 'CC-BY',
  beskrivning: '',
  plats_ovriga: [],
  plats_kvarter: [],
  ...over,
});

describe('textBucket', () => {
  it('groups ids by TEXT_BUCKET_SIZE, the same number the app uses', () => {
    expect(CLIENT_BUCKET_SIZE).toBe(TEXT_BUCKET_SIZE);
    expect(textBucket(0)).toBe(0);
    expect(textBucket(TEXT_BUCKET_SIZE - 1)).toBe(0);
    expect(textBucket(TEXT_BUCKET_SIZE)).toBe(1);
    expect(textPath(1234)).toBe(`texter/${textBucket(1234)}.json`);
  });
});

describe('hasText', () => {
  it('takes photos, art and drawings with an image, never maps', () => {
    expect(hasText(post())).toBe(true);
    expect(hasText(post({ typ: 'Bildkonst' }))).toBe(true);
    expect(hasText(post({ typ: 'Ritning' }))).toBe(true);
    expect(hasText(post({ typ: 'Karta' }))).toBe(false);
    expect(hasText(post({ typ: 'Text' }))).toBe(false);
    expect(hasText(post({ bild: ' ' }))).toBe(false);
  });
});

describe('placesOf', () => {
  it('puts other places before blocks and drops empty and repeated names', () => {
    expect(placesOf(post({ plats_ovriga: ['Slussen', ' ', 'Södermalm'], plats_kvarter: ['Kv. Pelikanen', 'slussen'] })))
      .toEqual(['Slussen', 'Södermalm', 'Kv. Pelikanen']);
  });

  it('copes with missing fields', () => {
    expect(placesOf({ id: 1 })).toEqual([]);
  });
});

describe('toTextEntry', () => {
  it('keeps the description verbatim, only trimmed', () => {
    const text = 'Vy mot Riddarholmen.\n\nI förgrunden — en ångbåt.';
    expect(toTextEntry(post({ beskrivning: `  ${text}\n` }))).toEqual({ d: text });
  });

  it('stores places alone when there is no description', () => {
    expect(toTextEntry(post({ plats_kvarter: ['Kv. Ormen'] }))).toEqual({ p: ['Kv. Ormen'] });
  });

  it('returns null when the post has neither', () => {
    expect(toTextEntry(post({ beskrivning: '   ' }))).toBeNull();
  });
});

describe('buildTexts', () => {
  it('writes only pictures with text, keyed by id in their bucket', () => {
    const buckets = buildTexts([
      post({ id: 3, beskrivning: 'Tre' }),
      post({ id: 1, plats_ovriga: ['Gamla stan'] }),
      post({ id: 2 }),
      post({ id: 4, typ: 'Karta', beskrivning: 'En karta' }),
      post({ id: TEXT_BUCKET_SIZE + 7, beskrivning: 'Sju' }),
    ]);
    expect([...buckets.keys()]).toEqual([0, 1]);
    expect(buckets.get(0)).toEqual({ 1: { p: ['Gamla stan'] }, 3: { d: 'Tre' } });
    expect(Object.keys(buckets.get(0)!)).toEqual(['1', '3']);
    expect(buckets.get(1)).toEqual({ [TEXT_BUCKET_SIZE + 7]: { d: 'Sju' } });
  });
});
