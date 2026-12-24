import { describe, expect, it } from 'vitest';
import maps from '../../public/data/kartor.json';
import standard from '../../profiles/standard.json';
import { CARD_IMAGES } from './cardImages';

describe('card images', () => {
  it('cover every mode and branch of the standard profile', () => {
    for (const [mode, branches] of Object.entries(standard.modes)) {
      expect(CARD_IMAGES[mode]).toBeTypeOf('number');
      for (const branch of branches) expect(CARD_IMAGES[branch]).toBeTypeOf('number');
    }
  });

  it('point to maps in the catalogue that have a thumbnail', () => {
    for (const id of Object.values(CARD_IMAGES)) {
      const map = maps.find((m) => m.id === id);
      expect(map?.thumb, `map ${id}`).toBeTruthy();
    }
  });
});
