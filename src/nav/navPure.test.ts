import { describe, expect, it } from 'vitest';
import { backLabel } from './backLabel';
import { navDirection } from './navDirection';

describe('navDirection', () => {
  it('treats a change of tab, or to and from Start, as a tab switch', () => {
    expect(navDirection(['har'], ['arkivet', 'kartboken'])).toBe('tab');
    expect(navDirection([], ['har'])).toBe('tab');
    expect(navDirection(['arkivet', 'kartboken', '92'], [])).toBe('tab');
  });

  it('pushes deeper and pops back within a tab', () => {
    expect(navDirection(['arkivet'], ['arkivet', 'kartboken'])).toBe('push');
    expect(navDirection(['arkivet', 'kartboken', '92'], ['arkivet', 'kartboken'])).toBe('pop');
  });

  it('does nothing for the same depth', () => {
    expect(navDirection([], [])).toBe('none');
    expect(navDirection(['arkivet', 'kartboken'], ['arkivet', 'kartmakarna'])).toBe('none');
  });
});

describe('backLabel', () => {
  it('names the parent screen', () => {
    expect(backLabel(['har', 'promenader'])).toBe('Här');
    expect(backLabel(['arkivet', 'kartboken', '92'])).toBe('Kartboken');
    expect(backLabel(['import'])).toBe('Start');
  });

  it('uses the short form of a long name, so the label fits the bar', () => {
    expect(backLabel(['da-och-nu', 'tona', '31552'])).toBe('Tona');
    expect(backLabel(['mitt-stockholm', 'mina-gator'])).toBe('Mitt');
  });

  it('says Tillbaka deeper down', () => {
    expect(backLabel(['da-och-nu', 'tidslinje', 'gamla-stan', '1900'])).toBe('Tillbaka');
  });
});
