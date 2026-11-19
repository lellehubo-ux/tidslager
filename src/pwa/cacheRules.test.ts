import { describe, expect, it } from 'vitest';
import { CATALOGUE_PATTERN, IMAGE_HOST_PATTERN } from './cacheRules';

describe('IMAGE_HOST_PATTERN', () => {
  it.each([
    'https://stockholmskallan.stockholm.se/contentfiles/x.jpg',
    'https://sklivedata.blob.core.windows.net/x.jpg',
  ])('matches %s', (url) => {
    expect(IMAGE_HOST_PATTERN.test(url)).toBe(true);
  });

  it.each([
    'https://stockholmskallan.stockholm.se.example/x.jpg',
    'http://stockholmskallan.stockholm.se/x.jpg',
    'https://example.com/https://sklivedata.blob.core.windows.net/x.jpg',
  ])('does not match %s', (url) => {
    expect(IMAGE_HOST_PATTERN.test(url)).toBe(false);
  });
});

describe('CATALOGUE_PATTERN', () => {
  it('matches catalogue json files', () => {
    expect(CATALOGUE_PATTERN.test('https://app.example/data/kartor/123.json')).toBe(true);
    expect(CATALOGUE_PATTERN.test('https://app.example/data/omraden/city/1900.json')).toBe(true);
  });

  it('does not match app assets', () => {
    expect(CATALOGUE_PATTERN.test('https://app.example/assets/index.js')).toBe(false);
    expect(CATALOGUE_PATTERN.test('https://app.example/manifest.webmanifest')).toBe(false);
  });
});
