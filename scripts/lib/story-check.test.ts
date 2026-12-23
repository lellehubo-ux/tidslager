import { describe, expect, it } from 'vitest';
import { checkStory } from './story-check.mjs';

const post = {
  id: 1,
  url: 'https://stockholmskallan.stockholm.se/post/1',
  titel: 'Karta över Norrmalm',
  tid: '1751',
  skapad: '1751',
  upphov: 'Okänd',
  upphov_detalj: '',
  beskrivning: 'Efter branden i Klara 1751 ritades en karta över Norrmalm.',
  sokord: ['Klara'],
  plats_kvarter: [],
  plats_ovriga: [],
};

const story = {
  id: '1751-test',
  itemId: 1,
  text: 'Efter branden ritades en karta. Den gäller Norrmalm och året 1751.',
  sourceUrls: [post.url],
  approved: false,
};

describe('checkStory', () => {
  it('passes a story that only uses facts from the post', () => {
    expect(checkStory(story, post)).toEqual([]);
  });

  it('flags a number that is not in the post', () => {
    expect(checkStory({ ...story, text: 'Efter branden ritades en karta. Den gäller året 1752.' }, post)).toContain(
      'talet 1752 finns inte i postens fält',
    );
  });

  it('flags a number written in letters that is not in the post', () => {
    const problems = checkStory({ ...story, text: 'Efter branden ritades tre kartor. Den gäller Norrmalm.' }, post);
    expect(problems).toContain('talet "tre" finns inte i postens fält');
  });

  it('accepts a number in letters when the post has the word or the digits', () => {
    const text = 'Efter branden ritades tre kartor. Den gäller Norrmalm och tolv kvarter.';
    expect(checkStory({ ...story, text }, { ...post, beskrivning: `${post.beskrivning} Tre kartor, 12 kvarter.` })).toEqual([]);
  });

  it('does not count digits inside a longer number', () => {
    // "1731" contains no whole 3, so "tre" must still be flagged.
    const problems = checkStory({ ...story, text: 'Efter branden ritades tre kartor. Den gäller Norrmalm.' }, { ...post, beskrivning: 'Klara 1731.' });
    expect(problems).toContain('talet "tre" finns inte i postens fält');
  });

  it('flags a proper name that is not in the post', () => {
    const problems = checkStory({ ...story, text: 'Efter branden ritades en karta. Den gjordes av Hårleman.' }, post);
    expect(problems).toContain('ordet "Hårleman" finns inte i postens fält');
  });

  it('flags long dashes, wrong sentence count and a wrong source url', () => {
    const problems = checkStory({ ...story, text: 'En karta — över Norrmalm.', sourceUrls: ['x'] }, post);
    expect(problems.join('|')).toMatch(/långt tankstreck/);
    expect(problems.join('|')).toMatch(/1 meningar/);
    expect(problems.join('|')).toMatch(/sourceUrls/);
  });

  it('flags a missing post', () => {
    expect(checkStory(story, undefined)).toEqual(['itemId 1 finns inte i råfilen']);
  });
});

describe('checkStory sentence counting', () => {
  it('does not split after initials', () => {
    // Four real sentences; split naively at "J.E." this would count as six.
    const text = 'Kartan gjordes av J.E. Carlberg. Den gäller Norrmalm. Året var 1751. Den visar Klara.';
    expect(checkStory({ ...story, text }, { ...post, beskrivning: `${post.beskrivning} Carlberg` })).toEqual([]);
  });
});
