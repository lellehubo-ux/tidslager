import { describe, expect, it } from 'vitest';
import { captionOf } from './caption';

const year = (label: string, from: number | null = null) => ({ label, from, to: from });

describe('captionOf', () => {
  it('drops a full stop at the end of the title before the year', () => {
    expect(captionOf({ title: 'Storkyrkan. Filmfotograf filmar från kyrkans tak.', year: year('19 oktober 1916', 1916) }))
      .toBe('Storkyrkan. Filmfotograf filmar från kyrkans tak, 19 oktober 1916');
  });

  it('shows the title alone when there is no year', () => {
    expect(captionOf({ title: 'Riddarholmskyrkan, interiör i maj 2011', year: year('-') })).toBe('Riddarholmskyrkan, interiör i maj 2011');
  });

  it('does not repeat a year the title already ends with', () => {
    expect(captionOf({ title: 'Stortorget 1902', year: year('1902', 1902) })).toBe('Stortorget 1902');
  });
});
