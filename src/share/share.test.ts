import { describe, expect, it, vi } from 'vitest';
import { shareDataFor, shareItem, type ShareData } from './share';

const item = {
  title: 'Karta öfver Stockholm',
  year: { from: 1855, to: 1855, label: '1855' },
  sourceUrl: 'https://stockholmskallan.stockholm.se/post/8955',
};
const data: ShareData = shareDataFor(item);

describe('shareDataFor', () => {
  it('shares title, tid verbatim and the link to the post', () => {
    expect(data).toEqual({ title: item.title, text: 'Karta öfver Stockholm, 1855', url: item.sourceUrl });
    const dated = shareDataFor({ ...item, year: { from: 1916, to: 1916, label: '19 oktober 1916' } });
    expect(dated.text).toBe('Karta öfver Stockholm, 19 oktober 1916');
  });

  it('leaves the year out when the source has none', () => {
    expect(shareDataFor({ ...item, year: { from: null, to: null, label: '-' } }).text).toBe(item.title);
  });

  it('never contains a long dash', () => {
    expect(JSON.stringify(data)).not.toContain('—');
  });
});

describe('shareItem', () => {
  it('uses the system share sheet when there is one', async () => {
    const share = vi.fn(async () => {});
    expect(await shareItem(data, { share })).toBe('shared');
    expect(share).toHaveBeenCalledWith(data);
  });

  it('treats a closed share sheet as cancelled, without copying', async () => {
    const abort = Object.assign(new Error('closed'), { name: 'AbortError' });
    const writeText = vi.fn(async () => {});
    const result = await shareItem(data, { share: async () => { throw abort; }, clipboard: { writeText } });
    expect(result).toBe('cancelled');
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies text and link when sharing is missing or refused', async () => {
    const writeText = vi.fn(async () => {});
    expect(await shareItem(data, { clipboard: { writeText } })).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(`${data.text}\n${data.url}`);
    const refused = Object.assign(new Error('no'), { name: 'NotAllowedError' });
    expect(await shareItem(data, { share: async () => { throw refused; }, clipboard: { writeText } })).toBe('copied');
    expect(await shareItem(data, { share: vi.fn(), canShare: () => false, clipboard: { writeText } })).toBe('copied');
  });

  it('fails when neither sharing nor the clipboard works', async () => {
    expect(await shareItem(data, {})).toBe('failed');
    expect(await shareItem(data, { clipboard: { writeText: async () => { throw new Error('blocked'); } } })).toBe('failed');
  });
});
