import { describe, expect, it } from 'vitest';

import { escapeRegExp } from './reg-exp';

describe('escapeRegExp', () => {
  it('returns a pattern source that matches the value literally', () => {
    const pattern = new RegExp(`^${escapeRegExp('src/a.d.ts')}$`);

    expect(pattern.test('src/a.d.ts')).toBe(true);
    expect(pattern.test('src/aXdXts')).toBe(false);
  });

  it('returns an empty pattern source for an empty value', () => {
    expect(escapeRegExp('')).toBe('');
  });
});
