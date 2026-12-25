import { describe, expect, it } from 'vitest';

// Every premium rule must sit under [data-look='premium'], so the plain look (enkel) keeps exactly the rules
// it had in enkel-v1.0 (hard rule 5, DESIGN-V2 §10).
const files = import.meta.glob<string>('./premium/*.css', { query: '?raw', import: 'default', eager: true });

const SCOPE = "[data-look='premium']";
const RECURSE = /^@(media|supports|starting-style|layer|container)\b/;

// Selectors of every style rule, recursing into conditional at-rules and skipping @keyframes and @import.
export function selectorsOf(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out: string[] = [];
  let i = 0;
  const walk = (end: number): void => {
    while (i < end) {
      const open = text.indexOf('{', i);
      const semi = text.indexOf(';', i);
      if (open === -1 || open >= end) return;
      // A statement at-rule (@import) ends before the next block.
      if (semi !== -1 && semi < open && text.slice(i, semi).trim().startsWith('@')) {
        i = semi + 1;
        continue;
      }
      const prelude = text.slice(i, open).trim();
      const close = matching(text, open);
      if (RECURSE.test(prelude)) {
        i = open + 1;
        walk(close);
      } else if (!prelude.startsWith('@')) {
        out.push(prelude);
      }
      i = close + 1;
    }
  };
  walk(text.length);
  return out;
}

function matching(text: string, open: number): number {
  let depth = 0;
  for (let j = open; j < text.length; j += 1) {
    if (text[j] === '{') depth += 1;
    else if (text[j] === '}') {
      depth -= 1;
      if (depth === 0) return j;
    }
  }
  throw new Error('Unbalanced braces');
}

describe('premium CSS scope', () => {
  it('finds the split files', () => {
    expect(Object.keys(files).length).toBeGreaterThan(10);
  });

  it.each(Object.entries(files))('%s scopes every selector to the premium look', (_name, css) => {
    for (const selector of selectorsOf(css)) {
      for (const part of selector.split(',')) {
        expect(part, `"${part.trim()}"`).toContain(SCOPE);
      }
    }
  });

  it('keeps each file at or under 200 lines', () => {
    for (const [name, css] of Object.entries(files)) {
      expect(css.split('\n').length, name).toBeLessThanOrEqual(200);
    }
  });

  it('parses nested blocks', () => {
    expect(selectorsOf("@media (x) { [data-look='premium'] a { b: c; } } @keyframes k { from { o: 0; } }")).toEqual([
      "[data-look='premium'] a",
    ]);
  });
});
