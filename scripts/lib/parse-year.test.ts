import { describe, expect, it } from 'vitest';
import { parseYear } from './parse-year.mjs';

describe('parseYear', () => {
  const cases: Array<[string, string, number | null, number | null]> = [
    ['1733', '', 1733, 1733],
    ['1802 till 1803', '', 1802, 1803],
    ['14 oktober 1903', '', 1903, 1903],
    ['1 januari 1995', '', 1995, 1995],
    ['1900 till 1950', '', 1900, 1950],
    ['600 till 800', '', 600, 800],
    ['-3700 till -2500', '', -3700, -2500],
    ['1900-1950', '', 1900, 1950],
    ['-', '1812', 1812, 1812],
    ['', '14 mars 1920', 1920, 1920],
    ['-', '', null, null],
    ['', '', null, null],
  ];
  it.each(cases)('tid %j, skapad %j -> %s..%s', (tid, skapad, from, to) => {
    const year = parseYear(tid, skapad);
    expect([year.from, year.to]).toEqual([from, to]);
  });

  it('keeps tid verbatim as label, also when skapad is used', () => {
    expect(parseYear('-', '1812').label).toBe('-');
    expect(parseYear('', '1812').label).toBe('');
    expect(parseYear('14 oktober 1903').label).toBe('14 oktober 1903');
  });

  it('does not throw on garbage', () => {
    expect(() => parseYear(undefined as unknown as string)).not.toThrow();
  });
});
