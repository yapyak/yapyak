import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { readEnv } from './env';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

describe('readEnv', () => {
  let cwd: string;
  let configUrl: string;

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'yapyak-env-'));
    configUrl = pathToFileURL(join(cwd, 'yapyak.config.ts')).href;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(cwd, {
      force: true,
      recursive: true,
    });
  });

  it('merges the env files under the environment variables', () => {
    vi.stubEnv('YAPYAK_TEST_LOCAL', 'de');
    writeFileSync(
      join(cwd, '.env'),
      'YAPYAK_TEST_LOAD=en\nYAPYAK_TEST_LOCAL=en\n',
    );
    writeFileSync(
      join(cwd, '.env.local'),
      'YAPYAK_TEST_LOAD=sv\nYAPYAK_TEST_LOCAL=sv\n',
    );
    const env = readEnv(configUrl);

    expect(env.YAPYAK_TEST_LOAD).toBe('sv');
    expect(env.YAPYAK_TEST_LOCAL).toBe('de');
    expect(process.env.YAPYAK_TEST_LOAD).toBeUndefined();
  });

  it('returns the environment variables when no env file exists', () => {
    vi.stubEnv('YAPYAK_TEST_LOAD', 'sv');

    expect(readEnv(configUrl).YAPYAK_TEST_LOAD).toBe('sv');
  });

  it('throws when an env file cannot be read', () => {
    mkdirSync(join(cwd, '.env'));

    expect(() => readEnv(configUrl)).toThrow(/Failed to read env file/);
  });
});
