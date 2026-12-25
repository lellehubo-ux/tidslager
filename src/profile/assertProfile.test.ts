import { describe, expect, it } from 'vitest';
import standard from '../../profiles/standard.json';
import enkel from '../../profiles/enkel.json';
import { assertProfile } from './assertProfile';

describe('assertProfile', () => {
  it('accepts both shipped profiles', () => {
    expect(assertProfile(standard).id).toBe('standard');
    expect(assertProfile(enkel).id).toBe('enkel');
  });

  it('rejects a missing appName', () => {
    expect(() => assertProfile({ ...standard, appName: '' })).toThrow(/appName/);
  });

  it('rejects an unknown navigation type', () => {
    expect(() => assertProfile({ ...standard, navigation: 'sidebar' })).toThrow(/navigation/);
  });

  it('rejects big-buttons without home buttons', () => {
    expect(() => assertProfile({ ...enkel, homeButtons: [] })).toThrow(/homeButtons/);
  });

  it('rejects a text scale below 1', () => {
    expect(() => assertProfile({ ...standard, textScale: 0.8 })).toThrow(/textScale/);
  });

  it('rejects a maxOriginalBytes that is not a positive number', () => {
    expect(() => assertProfile({ ...enkel, maxOriginalBytes: 0 })).toThrow(/maxOriginalBytes/);
    expect(() => assertProfile({ ...enkel, maxOriginalBytes: '20 MB' })).toThrow(/maxOriginalBytes/);
  });

  it('accepts a missing optional feature and rejects a non-boolean one', () => {
    expect(assertProfile({ ...enkel, features: { ...enkel.features } }).features.share).toBeUndefined();
    expect(() => assertProfile({ ...standard, features: { ...standard.features, share: 'yes' } })).toThrow(/features.share/);
  });
});
