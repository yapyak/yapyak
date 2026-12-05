import type { Locale } from './locale';
import type { NormalizedPersistenceConfig } from './persistence';

export type RuntimeMock = {
  adoptDocumentLocale: boolean;
  defaultLocale: Locale;
  detectUserLocale: boolean;
  locales: Locale[];
  persistence: NormalizedPersistenceConfig;
  syncHtmlAttributes: boolean;
};

export function buildRuntimeMock(runtime: Partial<RuntimeMock> = {}): {
  // biome-ignore-start lint/style/useNamingConvention: yap yap yap
  ADOPT_DOCUMENT_LOCALE: boolean;
  DEFAULT_LOCALE: Locale;
  DETECT_USER_LOCALE: boolean;
  LOCALES: Locale[];
  PERSISTENCE_CONFIG: NormalizedPersistenceConfig;
  SYNC_HTML_ATTRIBUTES: boolean;
  // biome-ignore-end lint/style/useNamingConvention: yap yap yap
} {
  const {
    adoptDocumentLocale = false,
    defaultLocale = 'en',
    detectUserLocale = false,
    locales = [
      'en',
      'sv',
    ],
    persistence = {
      type: 'none',
    },
    syncHtmlAttributes = false,
  } = runtime;
  return {
    ADOPT_DOCUMENT_LOCALE: adoptDocumentLocale,
    DEFAULT_LOCALE: defaultLocale,
    DETECT_USER_LOCALE: detectUserLocale,
    LOCALES: locales.includes(defaultLocale)
      ? locales
      : [
          defaultLocale,
          ...locales,
        ],
    PERSISTENCE_CONFIG: persistence,
    SYNC_HTML_ATTRIBUTES: syncHtmlAttributes,
  };
}
