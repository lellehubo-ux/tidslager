import { describe, expect, it } from 'vitest';
import { slugify as appSlug } from '../../src/personal/places';
import { slugify as buildSlug } from './streets.mjs';

// The app links private street names to the catalogue with its own copy of the slug; the two must agree.
describe('street slug', () => {
  it('is the same in the app and in the data build', () => {
    for (const name of ['Götgatan', 'Sankt Paulsgatan', 'Birger Jarlsgatan', 'Ölandsgatan', 'Mäster Samuelsgatan']) {
      expect(appSlug(name)).toBe(buildSlug(name));
    }
  });
});
