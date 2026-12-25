import { describe, expect, it } from 'vitest';
import { ZOOM_BASE_URL, zoomUrl } from '../config';
import { CATALOGUE_PATTERN, SOURCE_IMAGE_PATTERN, ZOOM_IMAGE_PATTERN } from './cacheRules';

describe('SOURCE_IMAGE_PATTERN', () => {
  it.each([
    'https://stockholmskallan.stockholm.se/contentfiles/x.jpg',
    'https://sklivedata.blob.core.windows.net/x.jpg',
  ])('matches %s', (url) => {
    expect(SOURCE_IMAGE_PATTERN.test(url)).toBe(true);
  });

  it.each([
    'https://stockholmskallan.stockholm.se.example/x.jpg',
    'http://stockholmskallan.stockholm.se/x.jpg',
    'https://lellehubo-ux.github.io/tidslager-zoom/92.jpg',
    'https://example.com/https://sklivedata.blob.core.windows.net/x.jpg',
  ])('does not match %s', (url) => {
    expect(SOURCE_IMAGE_PATTERN.test(url)).toBe(false);
  });
});

describe('CATALOGUE_PATTERN', () => {
  it('matches catalogue json files', () => {
    expect(CATALOGUE_PATTERN.test('https://app.example/data/kartor/123.json')).toBe(true);
    expect(CATALOGUE_PATTERN.test('https://app.example/data/omraden/city/1900.json')).toBe(true);
    // The text store is fetched on first use and cached like the other per-item files.
    expect(CATALOGUE_PATTERN.test('https://app.example/data/texter/65.json')).toBe(true);
  });

  it('does not match app assets', () => {
    expect(CATALOGUE_PATTERN.test('https://app.example/assets/index.js')).toBe(false);
    expect(CATALOGUE_PATTERN.test('https://app.example/manifest.webmanifest')).toBe(false);
  });
});

describe('ZOOM_IMAGE_PATTERN', () => {
  it('matches only the zoom repo', () => {
    expect(ZOOM_IMAGE_PATTERN.test('https://lellehubo-ux.github.io/tidslager-zoom/92.jpg')).toBe(true);
    expect(ZOOM_IMAGE_PATTERN.test('https://lellehubo-ux.github.io/other-repo/x.jpg')).toBe(false);
  });

  // The host lives in two places (config.ts and cacheRules.ts); this locks them together.
  it('matches urls built from ZOOM_BASE_URL', () => {
    expect(ZOOM_IMAGE_PATTERN.test(zoomUrl('92.jpg'))).toBe(true);
    expect(ZOOM_IMAGE_PATTERN.test(ZOOM_BASE_URL)).toBe(true);
  });
});
