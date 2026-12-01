import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getLocale, resetLocale } from './store';

vi.mock('yapyak/runtime', () => ({
  ADOPT_DOCUMENT_LOCALE: true,
  DEFAULT_LOCALE: 'en',
  DETECT_USER_LOCALE: true,
  LOCALES: [
    'en',
    'sv',
    'fr',
  ],
  PERSISTENCE_CONFIG: {
    key: 'locale',
    type: 'local-storage',
  },
  SYNC_HTML_ATTRIBUTES: false,
}));

function stubStorage(value: string | null) {
  vi.stubGlobal('localStorage', {
    getItem: () => value,
    removeItem: () => undefined,
    setItem: () => undefined,
  });
}

beforeEach(() => {
  vi.stubGlobal('window', {
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal('navigator', {
    languages: [
      'fr-FR',
    ],
  });
  stubStorage(null);
});

afterEach(() => {
  vi.unstubAllGlobals();
  resetLocale();
});

describe('getLocale', () => {
  describe('with `adoptDocumentLocale`', () => {
    it('prefers `<html lang>` over `navigator.languages` when supported', () => {
      vi.stubGlobal('document', {
        documentElement: {
          lang: 'SV',
        },
      });
      resetLocale();

      expect(getLocale()).toBe('sv');
    });

    it('prefers persisted locale over `<html lang>`', () => {
      stubStorage('fr');
      vi.stubGlobal('document', {
        documentElement: {
          lang: 'sv',
        },
      });
      resetLocale();

      expect(getLocale()).toBe('fr');
    });

    it('falls back to `navigator.languages` when `<html lang>` is unsupported', () => {
      vi.stubGlobal('document', {
        documentElement: {
          lang: 'de',
        },
      });
      resetLocale();

      expect(getLocale()).toBe('fr');
    });

    it('falls back to `navigator.languages` when `<html lang>` is empty', () => {
      vi.stubGlobal('document', {
        documentElement: {
          lang: '',
        },
      });
      resetLocale();

      expect(getLocale()).toBe('fr');
    });

    it('returns the default locale when `document` and `window` are undefined', () => {
      vi.stubGlobal('window', undefined);
      vi.stubGlobal('document', undefined);
      resetLocale();

      expect(getLocale()).toBe('en');
    });
  });
});
