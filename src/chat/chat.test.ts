import { describe, expect, it } from 'vitest';
import { citedSources, linesOf, splitAnswer, type CatalogueSource } from './answer';
import { forgetCode, readCode, saveCode } from './codeStore';
import { createSseParser, type SseEvent } from './sse';
import { starterQuestions } from './starters';
import { historyOf } from './useChat';

describe('SSE parser', () => {
  it('parses events split across chunks, also mid-line', () => {
    const events: SseEvent[] = [];
    const feed = createSseParser((e) => events.push(e));
    feed('event: delta\ndata: {"te');
    feed('xt":"Hej"}\n');
    feed('\nevent: sources\r\ndata: {"catalogue":[],"web":[]}\r\n\r\n: comment\n\nevent: done\ndata: {}\n\n');
    expect(events).toEqual([
      { event: 'delta', data: { text: 'Hej' } },
      { event: 'sources', data: { catalogue: [], web: [] } },
      { event: 'done', data: {} },
    ]);
  });

  it('skips blocks without data or with broken JSON', () => {
    const events: SseEvent[] = [];
    const feed = createSseParser((e) => events.push(e));
    feed('event: ping\n\nevent: delta\ndata: {nope\n\ndata: {"a":1}\n\n');
    expect(events).toEqual([{ event: 'message', data: { a: 1 } }]);
  });
});

describe('answer text', () => {
  const text = 'Ur Stockholmskällan\nPlan af Stockholm från 1802 [k:92]. En till [k:5] och [k:999].\n[[FÖRSLAG]]\n- Vilka kartor finns från 1700-talet?\n- Vem var Akrel?\n2. En tredje?\n- En fjärde?';
  const sources: CatalogueSource[] = [
    { id: 5, title: 'Fem', tid: '1900', sourceUrl: 'https://x/5' },
    { id: 92, title: 'Plan', tid: '1802', sourceUrl: 'https://x/92' },
    { id: 7, title: 'Aldrig citerad', tid: '1950', sourceUrl: 'https://x/7' },
  ];

  it('splits off up to three follow-up questions', () => {
    const { body, suggestions } = splitAnswer(text);
    expect(body.endsWith('[k:999].')).toBe(true);
    expect(suggestions).toEqual(['Vilka kartor finns från 1700-talet?', 'Vem var Akrel?', 'En tredje?']);
  });

  it('hides a half-streamed marker', () => {
    expect(splitAnswer('Svar.\n[[FÖR').body).toBe('Svar.');
    expect(splitAnswer('Svar [k:1]').body).toBe('Svar [k:1]');
  });

  it('numbers cited sources in order of first mention and drops unknown or uncited ids', () => {
    const { body } = splitAnswer(text);
    const cited = citedSources(body, sources);
    expect(cited.map((s) => s.id)).toEqual([92, 5]);
    const lines = linesOf(body, cited);
    expect(lines[0]).toEqual({ heading: 'Ur Stockholmskällan' });
    expect(lines[1]).toEqual({
      pieces: [{ text: 'Plan af Stockholm från 1802' }, { ref: 1, id: 92 }, { text: '. En till' }, { ref: 2, id: 5 }, { text: ' och' }, { text: '.' }],
    });
  });

  it('turns a long dash into a short one', () => {
    const lines = linesOf(`A ${String.fromCharCode(0x2014)} B`, []);
    expect(lines[0]).toEqual({ pieces: [{ text: `A ${String.fromCharCode(0x2013)} B` }] });
  });
});

describe('history sent to the server', () => {
  it('leaves out failed turns and the follow-up block, and starts with a question', () => {
    expect(
      historyOf([
        { role: 'assistant', text: 'gammalt' },
        { role: 'user', text: 'Fråga 1' },
        { role: 'assistant', text: 'Svar [k:1]\n[[FÖRSLAG]]\n- Mer?' },
        { role: 'user', text: 'Fråga 2' },
        { role: 'assistant', text: '', error: 'failed' },
        { role: 'user', text: 'Fråga 3' },
      ]),
    ).toEqual([
      { role: 'user', content: 'Fråga 1' },
      { role: 'assistant', content: 'Svar [k:1]' },
      { role: 'user', content: 'Fråga 2' },
      { role: 'user', content: 'Fråga 3' },
    ]);
  });
});

describe('code storage', () => {
  function fakeStorage() {
    const map = new Map<string, string>();
    return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v), removeItem: (k: string) => void map.delete(k) };
  }

  it('saves, reads and forgets the code', () => {
    const store = fakeStorage();
    expect(readCode(store)).toBe('');
    saveCode('  julklapp ', store);
    expect(readCode(store)).toBe('julklapp');
    forgetCode(store);
    expect(readCode(store)).toBe('');
  });

  it('keeps the code in memory when storage throws', () => {
    const broken = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    };
    saveCode('minne', broken);
    expect(readCode(broken)).toBe('minne');
    expect(readCode(null)).toBe('minne');
    forgetCode(broken);
    expect(readCode(null)).toBe('');
  });
});

describe('starter questions', () => {
  it('asks about the item in view, or fits the mode it was opened from', () => {
    expect(starterQuestions({ id: 92, title: 'Plan af Stockholm', tid: '1802' }, '/')[0]).toContain('Plan af Stockholm');
    const arkivet = starterQuestions(undefined, '/arkivet/kartboken');
    expect(arkivet).toHaveLength(3);
    expect(arkivet[0]).toMatch(/1600-talet/);
    expect(starterQuestions(undefined, '/')).toHaveLength(3);
  });
});
