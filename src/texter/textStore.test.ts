import { describe, expect, it } from 'vitest';
import { paragraphs, textFor, textPath } from './textStore';

describe('textPath', () => {
  it('points at the id bucket under texter/', () => {
    expect(textPath(0)).toBe('texter/0.json');
    expect(textPath(499)).toBe('texter/0.json');
    expect(textPath(32_710)).toBe('texter/65.json');
  });
});

describe('textFor', () => {
  const bucket = { 12: { d: 'Text' }, 14: { p: ['Slussen'] } };

  it('returns the entry for an id in the bucket', () => {
    expect(textFor(bucket, 12)).toEqual({ d: 'Text' });
    expect(textFor(bucket, 14)).toEqual({ p: ['Slussen'] });
  });

  it('returns null for an id without text, also for inherited keys', () => {
    expect(textFor(bucket, 13)).toBeNull();
    expect(textFor({}, 0)).toBeNull();
    expect(textFor(bucket, Number.NaN)).toBeNull();
  });
});

describe('paragraphs', () => {
  it('splits on line breaks and blank lines without changing the words', () => {
    expect(paragraphs('Första stycket.\r\n\r\nAndra — med tankstreck.\nTredje')).toEqual([
      'Första stycket.',
      'Andra — med tankstreck.',
      'Tredje',
    ]);
  });

  it('drops empty lines', () => {
    expect(paragraphs('\n  \nEtt\n\n')).toEqual(['Ett']);
  });
});
