import { describe, expect, it } from 'vitest';
import { decadeOfRow, toListItem } from '../../src/bildarkiv/pictures';
import type { PictureRow } from '../../src/types';
import { buildPictures, decadeOfYear, pictureIndex } from './pictures.mjs';

// The app reads the rows this build writes; the two sides must agree on the layout and on the decade files.
describe('Bildarkivet build and app', () => {
  it('name the decade file of a row the same way', () => {
    for (const year of [725, 1599, 1600, 1909, 2024, null]) {
      const row = [1, 'x', '-', year, year, 0, 0, 0, 0, 'a.jpg', '', 0] as PictureRow;
      expect(decadeOfRow(row)).toBe(decadeOfYear(year));
    }
  });

  it('round-trip a post into the item the app shows, with every credit field', () => {
    const base = 'https://stockholmskallan.stockholm.se/skblobs/';
    const built = buildPictures([{
      id: 42, url: 'https://stockholmskallan.stockholm.se/post/42', titel: 'Hötorget', typ: 'Foto', institution: 'Stadsmuseet',
      upphov: 'Lennart af Petersens', tid: '14 oktober 1963', skapad: '', licens: 'CC-BY-NC-ND', bild: `${base}ab/c d.jpg`,
      huvudfil: `${base}ab/c d.jpg`, bild_alt: '', objekt_id: 'Stadsmuseet | Fotonummer F 1', plats_kvarter: [],
      plats_ovriga: [], sokord: [], beskrivning: '',
    }]);
    const index = { ...pictureIndex(built), decades: [] };
    const item = toListItem(built.decades[0].rows[0] as PictureRow, index);
    expect(built.decades[0].decade).toBe('1960');
    expect(item).toMatchObject({
      id: 42, type: 'Foto', title: 'Hötorget', year: { from: 1963, to: 1963, label: '14 oktober 1963' },
      creator: 'Lennart af Petersens', institution: 'Stadsmuseet', licence: 'CC-BY-NC-ND',
      objectId: 'Stadsmuseet | Fotonummer F 1', thumb: `${base}ab/c%20d.jpg`, full: `${base}ab/c%20d.jpg`,
      sourceUrl: 'https://stockholmskallan.stockholm.se/post/42', areas: ['city'],
    });
  });
});
