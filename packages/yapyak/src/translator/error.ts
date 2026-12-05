import { parseRetryAfterMs } from './fetch';

/**
 * Error thrown when a translator fails.
 *
 * @example
 * ```ts
 * import { TranslatorError, createTranslator } from 'yapyak/translator';
 *
 * const translator = createTranslator({
 *   translate: () => {
 *     throw new TranslatorError('Auth failed', { vendor: 'my-vendor' });
 *   }
 * });
 * try {
 *   await translator({
 *     fileId: 'src/a.tsx',
 *     source: 'Save changes',
 *     sourceLocale: 'en',
 *     targetLocale: 'sv'
 *   });
 * } catch (error) {
 *   if (error instanceof TranslatorError) {
 *     console.error(`${error.vendor}: ${error.message}`); // output: 'my-vendor: Auth failed'
 *   }
 * }
 * ```
 */
export class TranslatorError extends Error {
  /** The suggested wait in milliseconds. */
  retryAfter: number | undefined;

  /** The HTTP status code. */
  status: number | undefined;

  /** The translator vendor id. */
  vendor: string;

  constructor(
    message: string,
    options: {
      cause?: unknown;
      retryAfter?: number;
      status?: number;
      vendor: string;
    },
  ) {
    super(
      message,
      options.cause === undefined
        ? undefined
        : {
            cause: options.cause,
          },
    );
    this.name = 'TranslatorError';
    this.retryAfter = options.retryAfter;
    this.status = options.status;
    this.vendor = options.vendor;
  }
}

/**
 * Error thrown when the provider rate-limits the request.
 */
export class TranslatorRateLimitError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      retryAfter?: number;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorRateLimitError';
  }
}

/**
 * Error thrown when the provider refuses the credentials or the account.
 *
 * @remarks
 * Ends the batch. The batch sends no later chunk and passes this error to `onChunkError` for each one.
 */
export class TranslatorAuthError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorAuthError';
  }
}

/**
 * Error thrown when the provider response is not parseable or has the wrong shape.
 */
export class TranslatorInvalidResponseError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorInvalidResponseError';
  }
}

/**
 * Error thrown when the provider signals that the token limit truncated the response.
 */
export class TranslatorTruncatedError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorTruncatedError';
  }
}

/** Error thrown when the provider request times out or aborts. */
export class TranslatorTimeoutError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorTimeoutError';
  }
}

/**
 * Error thrown when the provider blocks the response via a safety filter.
 */
export class TranslatorSafetyError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorSafetyError';
  }
}

/**
 * Error thrown when the provider returns an HTTP error or the network request fails.
 */
export class TranslatorNetworkError extends TranslatorError {
  constructor(
    message: string,
    options: {
      cause?: unknown;
      status?: number;
      vendor: string;
    },
  ) {
    super(message, options);
    this.name = 'TranslatorNetworkError';
  }
}

export async function responseToError(
  response: Response,
  vendor: string,
): Promise<TranslatorError> {
  let body: string;
  try {
    body = await response.text();
  } catch {
    body = '';
  }
  const detail = extractBodyDetail(body);
  const message = `yapyak ${vendor}: HTTP ${response.status}${detail === '' ? '' : ` — ${detail}`}`;
  if (response.status === 429) {
    return new TranslatorRateLimitError(message, {
      retryAfter: parseRetryAfterMs(response.headers.get('retry-after')),
      vendor,
    });
  }
  if (response.status === 401 || response.status === 403) {
    return new TranslatorAuthError(message, {
      vendor,
    });
  }
  return new TranslatorNetworkError(message, {
    status: response.status,
    vendor,
  });
}

function extractBodyDetail(body: string): string {
  if (body === '') {
    return '';
  }
  try {
    const parsed: unknown = JSON.parse(body);
    if (parsed && typeof parsed === 'object') {
      const record = parsed as Record<string, unknown>;
      const nested = record.error;
      if (nested && typeof nested === 'object') {
        const nestedMessage = (nested as Record<string, unknown>).message;
        if (typeof nestedMessage === 'string' && nestedMessage !== '') {
          return nestedMessage;
        }
      }
      if (typeof record.message === 'string' && record.message !== '') {
        return record.message;
      }
    }
  } catch {}
  return body;
}

export function causeToError(cause: unknown, vendor: string): TranslatorError {
  if (cause instanceof Error) {
    if (cause.name === 'AbortError' || cause.name === 'TimeoutError') {
      return new TranslatorTimeoutError(
        `yapyak ${vendor}: request timed out or was aborted.`,
        {
          cause,
          vendor,
        },
      );
    }
  }
  const reason = cause instanceof Error ? cause.message : String(cause);
  return new TranslatorNetworkError(
    `yapyak ${vendor}: network error — ${reason}.`,
    {
      cause,
      vendor,
    },
  );
}
