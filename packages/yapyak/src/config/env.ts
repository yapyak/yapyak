import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const ENV_FILES = [
  '.env',
  '.env.local',
];

/**
 * Reads the environment variables.
 *
 * @remarks
 * Joins them with the values in `.env.local` and `.env` next to the config. An environment variable wins over `.env.local`, and `.env.local` wins over `.env`. The files never reach `process.env`.
 *
 * @param configUrl - The config URL.
 *
 * @throws {Error} when an env file cannot be read.
 *
 * @example
 * ```ts [yapyak.config.ts]
 * import { defineConfig, readEnv } from 'yapyak/config';
 * import { anthropic } from '@yapyak/anthropic';
 *
 * const env = readEnv(import.meta.url);
 * export default defineConfig({
 *   translator: anthropic({ apiKey: env.ANTHROPIC_API_KEY })
 * });
 * ```
 */
export function readEnv(configUrl: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const name of ENV_FILES) {
    const path = fileURLToPath(new URL(name, configUrl));
    if (!existsSync(path)) {
      continue;
    }
    try {
      Object.assign(env, parseEnv(readFileSync(path, 'utf-8')));
    } catch (cause) {
      throw new Error(`Failed to read env file ${path}.`, {
        cause,
      });
    }
  }
  Object.assign(env, process.env);
  return env;
}
