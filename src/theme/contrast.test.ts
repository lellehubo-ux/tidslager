import { describe, expect, it } from 'vitest';
import tokens from './tokens.json';

function channel(hex: string, start: number): number {
  const value = parseInt(hex.slice(start, start + 2), 16) / 255;
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

describe.each([
  ['light', tokens.looks.plain.light],
  ['dark', tokens.looks.plain.dark],
  ['premium light', tokens.looks.premium.light],
  ['premium dark', tokens.looks.premium.dark],
])('%s theme contrast (SPEC §4)', (_name, c) => {
  it('body text reaches AAA (7:1) on paper and surface', () => {
    expect(contrast(c.ink, c.paper)).toBeGreaterThanOrEqual(7);
    expect(contrast(c.ink, c.surface)).toBeGreaterThanOrEqual(7);
  });

  it('muted text, accent, focus and error reach AA (4.5:1) on paper', () => {
    for (const color of [c.inkMuted, c.accent, c.focus, c.error]) {
      expect(contrast(color, c.paper)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('text on accent buttons reaches AA', () => {
    expect(contrast(c.onAccent, c.accent)).toBeGreaterThanOrEqual(4.5);
  });
});

describe.each([
  ['premium light', tokens.looks.premium.light],
  ['premium dark', tokens.looks.premium.dark],
])('%s extra tokens', (_name, c) => {
  it('body text reaches AAA on raised surfaces and success reaches AA', () => {
    expect(contrast(c.ink, c.surfaceRaised)).toBeGreaterThanOrEqual(7);
    expect(contrast(c.success, c.paper)).toBeGreaterThanOrEqual(4.5);
  });

  it('accent text reaches AA on the soft accent surface (secondary buttons)', () => {
    expect(contrast(c.accent, c.accentSoft)).toBeGreaterThanOrEqual(4.5);
  });

  it('hero text reaches AAA and hero gold reaches AA on the map table (DESIGN-V2 §7.1)', () => {
    expect(contrast(c.heroInk, c.mapTable)).toBeGreaterThanOrEqual(7);
    expect(contrast(c.heroGold, c.mapTable)).toBeGreaterThanOrEqual(4.5);
  });

  it('muted text reaches AA on raised surfaces', () => {
    expect(contrast(c.inkMuted, c.surfaceRaised)).toBeGreaterThanOrEqual(4.5);
  });
});
