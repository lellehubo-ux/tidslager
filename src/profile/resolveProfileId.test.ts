import { describe, expect, it } from 'vitest';
import { resolveProfileId } from './resolveProfileId';

describe('resolveProfileId', () => {
  it('maps the enkel mode to the enkel profile', () => {
    expect(resolveProfileId('enkel')).toBe('enkel');
  });

  it.each(['development', 'production', 'test', 'Enkel', '', undefined])(
    'falls back to standard for %s',
    (mode) => {
      expect(resolveProfileId(mode)).toBe('standard');
    },
  );
});
