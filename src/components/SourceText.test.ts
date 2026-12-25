import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { ItemText } from '../types';
import { SourceText } from './SourceText';

const render = (text: ItemText | null | undefined) => renderToStaticMarkup(createElement(SourceText, { text }));

describe('SourceText', () => {
  it('renders nothing while loading or without text', () => {
    expect(render(undefined)).toBe('');
    expect(render(null)).toBe('');
    expect(render({})).toBe('');
  });

  it('shows the description as source paragraphs under its label, then the places', () => {
    const html = render({ d: 'Vy mot slottet.\n\nTaget från Skeppsholmen — 1890.', p: ['Slussen', 'Kv. Ormen'] });
    expect(html).toContain('Ur Stockholmskällan');
    expect(html).toContain('<p class="description">Vy mot slottet.</p><p class="description">Taget från Skeppsholmen — 1890.</p>');
    expect(html).toContain('Plats: Slussen, Kv. Ormen');
  });

  it('shows places alone without the label', () => {
    const html = render({ p: ['Gamla stan'] });
    expect(html).not.toContain('Ur Stockholmskällan');
    expect(html).toContain('Plats: Gamla stan');
  });
});
