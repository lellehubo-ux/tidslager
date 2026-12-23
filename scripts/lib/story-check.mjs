// Mechanical fact check for curated Dagens stories (hard rule 1: facts only from sources).
// A story passes when every number and every proper-looking word in its text can be found in the post's own fields.

const MIN_SENTENCES = 2;
const MAX_SENTENCES = 4;
const STEM_LENGTH = 5;

// Numbers written as words. "en"/"ett" are left out: they are almost always the article, not a count.
const NUMBER_WORDS = {
  två: 2, tre: 3, fyra: 4, fem: 5, sex: 6, sju: 7, åtta: 8, nio: 9, tio: 10, elva: 11, tolv: 12, hundra: 100, tusen: 1000,
};

/** True when `token` occurs in `text` as a whole word or number (not inside a longer one). */
function hasWhole(text, token) {
  return new RegExp(`(?<![\\p{L}\\p{N}])${token}(?![\\p{L}\\p{N}])`, 'u').test(text);
}

function sentencesOf(text) {
  // A single letter before the full stop is an initial or abbreviation ("J.E. Carlberg", "d.ä."), not a sentence end.
  return text.split(/(?<=[.!?])(?<!\b\p{L}\.)\s+/u).filter((part) => part.trim().length > 0);
}

function sourceText(post) {
  return [post.titel, post.tid, post.skapad, post.upphov, post.upphov_detalj, post.beskrivning, ...(post.sokord ?? []), ...(post.plats_kvarter ?? []), ...(post.plats_ovriga ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

/** Capitalised words that do not start a sentence: names, places, institutions. */
function properWords(text) {
  const words = [];
  for (const sentence of sentencesOf(text)) {
    const tokens = sentence.match(/[\p{L}\p{N}:-]+/gu) ?? [];
    tokens.slice(1).forEach((token) => {
      if (/^\p{Lu}\p{Ll}/u.test(token)) words.push(token);
    });
  }
  return words;
}

/**
 * @param {{ id: string, itemId: number, text: string, sourceUrls: string[] }} story
 * @param {object | undefined} post raw post with `story.itemId`
 * @returns {string[]} problems, empty when the story passes
 */
export function checkStory(story, post) {
  if (!post) return [`itemId ${story.itemId} finns inte i råfilen`];
  const problems = [];
  const source = sourceText(post);

  if (story.text.includes('—')) problems.push('långt tankstreck (—) i texten');
  const count = sentencesOf(story.text).length;
  if (count < MIN_SENTENCES || count > MAX_SENTENCES) problems.push(`${count} meningar (ska vara ${MIN_SENTENCES}–${MAX_SENTENCES})`);
  if (story.sourceUrls.length !== 1 || story.sourceUrls[0] !== post.url) problems.push(`sourceUrls ska vara [${post.url}]`);
  if (story.approved !== false && story.approved !== true) problems.push('approved saknas');

  for (const number of new Set(story.text.match(/\d+/g) ?? [])) {
    if (!source.includes(number)) problems.push(`talet ${number} finns inte i postens fält`);
  }
  // A count written in letters ("tre trappor") passes when the post has the same word or the digits ("3 trappor").
  const words = story.text.toLowerCase().match(/\p{L}+/gu) ?? [];
  for (const word of new Set(words.filter((w) => Object.hasOwn(NUMBER_WORDS, w)))) {
    if (!hasWhole(source, word) && !hasWhole(source, String(NUMBER_WORDS[word]))) {
      problems.push(`talet "${word}" finns inte i postens fält`);
    }
  }
  for (const word of new Set(properWords(story.text))) {
    const stem = word.toLowerCase().slice(0, STEM_LENGTH);
    if (!source.includes(stem)) problems.push(`ordet "${word}" finns inte i postens fält`);
  }
  return problems;
}
