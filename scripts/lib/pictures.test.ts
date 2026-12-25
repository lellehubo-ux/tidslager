import { describe, expect, it } from 'vitest';
import { Dictionary, THUMB_BASE, buildPictures, isPicture, pictureIndex, toPictureRow } from './pictures.mjs';

const post = (over: Record<string, unknown> = {}) => ({
  id: 1,
  url: 'https://stockholmskallan.stockholm.se/post/1',
  titel: 'Vy över staden',
  typ: 'Foto',
  institution: 'Stadsmuseet',
  upphov: 'Okänd',
  tid: '1900 till 1910',
  skapad: '',
  licens: 'CC-BY',
  bild: `${THUMB_BASE}3e/3ed4.jpg`,
  huvudfil: `${THUMB_BASE}3e/3ed4.jpg`,
  bild_alt: '',
  objekt_id: 'Stadsmuseet | Fotonummer C 1',
  plats_kvarter: [],
  plats_ovriga: [],
  sokord: [],
  beskrivning: '',
  ...over,
});

const dicts = () => ({ types: new Dictionary(), creators: new Dictionary(), institutions: new Dictionary(), licences: new Dictionary() });

describe('isPicture', () => {
  it('takes photos, art and drawings with an image and a licence', () => {
    expect(isPicture(post())).toBe(true);
    expect(isPicture(post({ typ: 'Bildkonst' }))).toBe(true);
    expect(isPicture(post({ typ: 'Ritning' }))).toBe(true);
  });

  it('leaves out maps, texts, posts without an image and posts without a licence', () => {
    expect(isPicture(post({ typ: 'Karta' }))).toBe(false);
    expect(isPicture(post({ typ: 'Text' }))).toBe(false);
    expect(isPicture(post({ bild: '' }))).toBe(false);
    expect(isPicture(post({ licens: ' ' }))).toBe(false);
  });
});

describe('toPictureRow', () => {
  it('keeps tid verbatim, shortens the thumb and drops the empty optional tail', () => {
    const row = toPictureRow(post(), dicts());
    expect(row).toEqual([1, 'Vy över staden', '1900 till 1910', 1900, 1910, 0, 0, 0, 0, '3e/3ed4.jpg', 'Stadsmuseet | Fotonummer C 1', 0]);
  });

  it('keeps huvudfil only when it is another file than bild, and the source url only when it is not the standard one', () => {
    const row = toPictureRow(post({ huvudfil: 'https://x.se/a.tif', url: 'https://x.se/post' }), dicts());
    expect(row.slice(12)).toEqual(['https://x.se/a.tif', '', 'https://x.se/post']);
  });

  it('keeps alt text and sets the area bits from the area patterns', () => {
    const row = toPictureRow(post({ bild_alt: 'Slussen', titel: 'Slussen och Gamla stan' }), dicts());
    expect(row[11]).toBe(0b11); // gamla-stan (bit 0) and sodermalm (bit 1, via Slussen)
    expect(row.slice(12)).toEqual([0, 'Slussen']);
  });

  it('shares repeated strings through the dictionaries', () => {
    const d = dicts();
    toPictureRow(post({ upphov: 'A' }), d);
    const row = toPictureRow(post({ upphov: 'B', id: 2 }), d);
    toPictureRow(post({ upphov: 'A', id: 3 }), d);
    expect(row[6]).toBe(1);
    expect(d.creators.values).toEqual(['A', 'B']);
  });
});

describe('buildPictures', () => {
  const posts = [
    post({ id: 5, tid: '1905' }),
    post({ id: 4, tid: '1882' }),
    post({ id: 3, tid: '-', skapad: '' }),
    post({ id: 2, tid: '1905', titel: 'Gamla stan' }),
    post({ id: 9, typ: 'Karta', tid: '1700' }),
  ];
  const built = buildPictures(posts);

  it('groups pictures by decade, oldest first, ties by id, unknown years last', () => {
    expect(built.total).toBe(4);
    expect(built.decades.map((d) => d.decade)).toEqual(['1880', '1900', 'okand']);
    expect(built.decades[1].rows.map((row) => row[0])).toEqual([2, 5]);
  });

  it('counts each decade per area for the filter chips', () => {
    const index = pictureIndex(built);
    expect(index.areas).toEqual(['gamla-stan', 'sodermalm', 'ostermalm', 'city']);
    expect(index.decades[1]).toEqual({ decade: '1900', count: 2, areas: [1, 0, 0, 0] });
    expect(index.types).toEqual(['Foto']);
  });
});
