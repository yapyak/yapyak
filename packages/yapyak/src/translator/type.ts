import type { Locale } from '../locale';

/**
 * The message context.
 */
export type MessageContext = {
  /** The enclosing attribute name. */
  enclosingAttribute?: string;
  /** The enclosing component name. */
  enclosingComponent: string;
  /** The enclosing element name. */
  enclosingElement: string | undefined;
  /** The code snippet. */
  snippet: string;
};

/**
 * The translation example.
 */
export type TranslationExample = {
  /** The source string. */
  source: string;
  /** The translation. */
  translation: string;
};

/**
 * Request shape for {@link Translator}.
 */
export type TranslateRequest = {
  /** The call-site context. */
  context?: MessageContext;
  /** The disambiguation context. */
  disambiguation?: string;
  /** The style-reference examples. */
  examples?: TranslationExample[];
  /** The file path. */
  fileId: string;
  /** The source string. */
  source: string;
  /** The source locale. */
  sourceLocale: Locale;
  /** The target locale. */
  targetLocale: Locale;
};

/**
 * Translates source strings into target locales.
 *
 * @see {@link createTranslator}
 */
export type Translator = {
  /**
   * Translates a batch of requests.
   *
   * @param requests - The requests.
   * @param options - The options.
   */
  batch?(
    requests: TranslateRequest[],
    options?: TranslateBatchOptions,
  ): Promise<string[]>;
  /**
   * The call-site context level.
   */
  context?: ContextLevel;
  /**
   * The maximum style-reference examples per request.
   */
  examples?: number;
  /**
   * The stable identifier.
   *
   * @remarks
   * Convention: lowercase suffix matching the package name.
   */
  id: string;
  (request: TranslateRequest): Promise<string>;
};

/** Options for {@link Translator}. */
export type TranslateBatchOptions = {
  /** Called when a chunk resolves. */
  onChunk?: (count: number) => void;
  /**
   * Called when a chunk resolves with its per-locale translations.
   *
   * @remarks
   * Fires before `onChunk`. The `result` array is aligned with `requests`.
   */
  onChunkComplete?: (
    requests: TranslateRequest[],
    result: LocaleTranslations[],
  ) => void;
  /**
   * Called when a chunk fails after retries.
   *
   * @remarks
   * Abort errors do not fire this callback; they propagate via `signal`. After a {@link TranslatorAuthError}, fires for every chunk not yet sent.
   */
  onChunkError?: (error: unknown, requests: TranslateRequest[]) => void;
  /** The abort signal. */
  signal?: AbortSignal;
};

/**
 * The context level. Determines how much call-site context is passed to the translator.
 *
 * - `'none'`: sends the source string only.
 * - `'minimal'`: sends the source string, the component name, and the enclosing element.
 * - `'rich'`: sends the source string, the component name, the enclosing element, and the surrounding code snippet.
 */
export type ContextLevel = 'none' | 'minimal' | 'rich';

/** An item in a translate batch. */
export type TranslateItem = {
  /** The enclosing attribute name. */
  attribute?: string;
  /** The enclosing component name. */
  component?: string;
  /** The disambiguation context. */
  disambiguation?: string;
  /** The enclosing element name. */
  element?: string;
  /** The style-reference examples. */
  examples?: TranslationExample[];
  /** The code snippet. */
  snippet?: string;
  /** The source string. */
  source: string;
};

/**
 * The locale translations. Holds one translated string per target locale.
 */
export type LocaleTranslations = Record<string, string>;

/**
 * Request shape for the `translate` callback.
 */
export type TranslateBatchRequest = {
  /** The items to translate. */
  items: TranslateItem[];
  /** The abort signal. */
  signal?: AbortSignal;
  /** The source locale. */
  sourceLocale: Locale;
  /** The target locales. */
  targetLocales: Locale[];
};

/**
 * Translates a batch of items into every target locale.
 *
 * @remarks
 * Returns one item per input, in order.
 */
export type TranslateFn = (
  request: TranslateBatchRequest,
) => LocaleTranslations[] | Promise<LocaleTranslations[]>;

/** Input for {@link createTranslator}. */
export type CreateTranslatorInput = {
  /**
   * The maximum items per `translate` call.
   *
   * @defaultValue `25`
   */
  batchSize?: number;
  /**
   * The maximum parallel `translate` calls.
   *
   * @defaultValue `5`
   */
  concurrency?: number;
  /**
   * The call-site context level.
   *
   * @defaultValue `'minimal'`
   */
  context?: ContextLevel;
  /**
   * The maximum style-reference examples per request.
   *
   * @defaultValue `5`, or `0` when `context` is `'none'`
   */
  examples?: number;
  /**
   * The stable identifier.
   *
   * @defaultValue `'custom'`
   */
  id?: string;
  /** The translate callback. */
  translate: TranslateFn;
};
