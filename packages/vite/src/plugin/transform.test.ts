import type { LocaleResolver } from '../locale-resolver';

import { describe, expect, it, vi } from 'vitest';
import { normalizeYapyakConfig } from 'yapyak/config/internal';
import { createProcessor } from 'yapyak/processor';

import { createState } from './state';
import { createTransformPlugin } from './transform';
import { join } from 'node:path';

function buildResolver(): LocaleResolver {
  return {
    getDiscovery: () => ({
      defaultLocale: 'en',
      locales: [
        'en',
        'sv',
      ],
      sourceLocale: 'en',
      warnings: [],
    }),
    getEmittedLocales: () => ({
      defaultLocale: 'en',
      locales: [
        'en',
        'sv',
      ],
    }),
    getLocaleData: () => ({
      sv: {
        'src/a.tsx': {
          Hello: 'Hej',
        },
      },
    }),
    getProjectLocales: () => ({
      defaultLocale: 'en',
      locales: [
        'en',
        'sv',
      ],
      sourceLocale: 'en',
    }),
    invalidateData: () => {},
    invalidateStructure: () => {},
  };
}

type TransformFnResult = {
  code: string;
  map: unknown;
} | null;

type TransformFn = (code: string, id: string) => TransformFnResult;

type TransformObjectHook = {
  filter:
    | {
        id: {
          exclude: RegExp[];
          include?: RegExp;
        };
      }
    | undefined;
  handler: TransformFn;
  order: 'pre';
};

function buildContext(
  consumer: 'client' | 'server',
  addWatchFile?: () => void,
): ThisParameterType<TransformFn> {
  return {
    ...(addWatchFile === undefined
      ? {}
      : {
          addWatchFile,
        }),
    environment: {
      config: {
        consumer,
      },
    },
  } as ThisParameterType<TransformFn>;
}

type WatchChangeFn = (
  id: string,
  change: {
    event: 'create' | 'delete' | 'update';
  },
) => void;

function buildHookProcessor() {
  return createProcessor({
    extensions: [
      '.tsx',
    ],
    id: 'react',
    runtime: {
      componentHook: {
        evidencePattern: /^use[A-Z]/,
        invoke: 'useYapyak',
        namePattern: /^[A-Z]|^use[A-Z]/,
      },
      module: '@yapyak/react/internal',
    },
  });
}

function buildState(projectRoot: string) {
  const state = createState();
  state.normalized = normalizeYapyakConfig({});
  state.resolver = buildResolver();
  state.projectRoot = projectRoot;
  state.filter = () => true;
  return state;
}

describe('createTransformPlugin', () => {
  describe('transform', () => {
    it('returns a `transform` hook that runs before other `pre` plugins', () => {
      const plugin = createTransformPlugin(buildState('/project'));

      expect(plugin.enforce).toBe('pre');
      expect((plugin.transform as TransformObjectHook).order).toBe('pre');
    });

    it('holds no filter before the config resolves', () => {
      const plugin = createTransformPlugin(createState());

      expect((plugin.transform as TransformObjectHook).filter).toBeUndefined();
    });

    it('holds a filter that keeps every id inside the project root', () => {
      const plugin = createTransformPlugin(buildState('/project'));
      const include = (plugin.transform as TransformObjectHook).filter?.id
        .include;

      expect(include?.test('/project/src/a.tsx')).toBe(true);
      expect(include?.test('/src/a.tsx')).toBe(false);
      expect(include?.test('/projects/src/a.tsx')).toBe(false);
    });

    it('holds a filter that skips every virtual and non-code id', () => {
      const plugin = createTransformPlugin(buildState('/project'));
      const exclude =
        (plugin.transform as TransformObjectHook).filter?.id.exclude ?? [];

      expect(
        exclude.some((pattern) => pattern.test('\0virtual:something')),
      ).toBe(true);
      expect(
        exclude.some((pattern) => pattern.test('/project/src/a.tsx?raw')),
      ).toBe(true);
      expect(
        exclude.some((pattern) => pattern.test('/project/src/a.tsx')),
      ).toBe(false);
    });

    it('holds no project root restriction when an include pattern is a `RegExp`', () => {
      const state = buildState('/project');
      state.normalized = normalizeYapyakConfig({
        include: /\.tsx$/,
      });
      const plugin = createTransformPlugin(state);

      expect(
        (plugin.transform as TransformObjectHook).filter?.id.include,
      ).toBeUndefined();
    });

    it('holds no project root restriction when an include pattern leaves the project root', () => {
      const state = buildState('/project');
      state.normalized = normalizeYapyakConfig({
        include: [
          'src',
          '../src',
        ],
      });
      const plugin = createTransformPlugin(state);

      expect(
        (plugin.transform as TransformObjectHook).filter?.id.include,
      ).toBeUndefined();
    });

    it('returns `null` for a virtual module id', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '\0virtual:something',
      );

      expect(result).toBeNull();
    });

    it('returns `null` for an id with a `?raw` query', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx?raw',
      );

      expect(result).toBeNull();
    });

    it('returns `null` when the filter rejects the file', () => {
      const state = buildState('/project');
      state.filter = () => false;
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      expect(result).toBeNull();
    });

    it('returns `null` when the source has no `yapyak` import', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        'const value = 1;\n',
        '/project/src/a.tsx',
      );

      expect(result).toBeNull();
    });

    it('returns `null` when the source has no `t()` calls', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { locales } from 'yapyak';\nconst value = locales;\n`,
        '/project/src/a.tsx',
      );

      expect(result).toBeNull();
    });

    it('transforms a source without `t()` calls when the processor declares a component hook', () => {
      const state = buildState('/project');
      state.normalized = normalizeYapyakConfig({
        processors: [
          buildHookProcessor(),
        ],
      });
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { format } from 'yapyak';\nexport function Header() { return format.number(1); }\n`,
        '/project/src/a.tsx',
      );

      expect(result?.code).toContain(
        'Header() {useYapyak(); return format.number(1); }',
      );
    });

    it('transforms a source without a `yapyak` import when the processor declares a component hook', () => {
      const state = buildState('/project');
      state.normalized = normalizeYapyakConfig({
        processors: [
          buildHookProcessor(),
        ],
      });
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        'export function Header() { return <p>{getGreeting()}</p>; }\n',
        '/project/src/a.tsx',
      );

      expect(result?.code).toContain(
        'Header() {useYapyak(); return <p>{getGreeting()}</p>; }',
      );
    });

    it('transforms a source with `t()` calls into rewritten code', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      expect(result).not.toBeNull();
      expect(result?.code).toContain('Hello');
    });

    it('strips the query from the id before transforming', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx?v=1',
      );

      expect(result).not.toBeNull();
      expect(result?.code).toContain('Hej');
    });

    it('emits every translation when the source has two `t()` calls', () => {
      const state = buildState('/project');
      state.resolver = {
        ...buildResolver(),
        getLocaleData: () => ({
          sv: {
            'src/a.tsx': {
              Hello: 'Hej',
              World: 'Världen',
            },
          },
        }),
      };
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nexport const a = () => t('Hello');\nexport const b = () => t('World');\n`,
        '/project/src/a.tsx',
      );

      expect(result?.code).toContain('Hej');
      expect(result?.code).toContain('Världen');
    });

    it('emits a locale file source when serving a server environment', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('server'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      expect(result?.code).toContain(
        `import { registerLocaleFileSource as _registerLocaleFileSource } from 'yapyak/dev/internal';`,
      );
      expect(result?.code).toContain(
        JSON.stringify({
          en: join('/project', 'locales', 'en.json'),
          sv: join('/project', 'locales', 'sv.json'),
        }),
      );
    });

    it('emits no locale file source when serving a client environment', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const result = transform.call(
        buildContext('client'),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      expect(result?.code).not.toContain('registerLocaleFileSource');
    });

    it('registers every locale file as a watch file when building', () => {
      const state = buildState('/project');
      state.command = 'build';
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;
      const addWatchFile = vi.fn();

      transform.call(
        buildContext('client', addWatchFile),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      expect(addWatchFile).toHaveBeenCalledWith(
        join('/project', 'locales', 'en.json'),
      );
      expect(addWatchFile).toHaveBeenCalledWith(
        join('/project', 'locales', 'sv.json'),
      );
    });

    it('returns the cached result for the same id and source when building', () => {
      const state = buildState('/project');
      state.command = 'build';
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;
      const addWatchFile = vi.fn();
      const code = `import { t } from 'yapyak';\nt('Hello');\n`;

      const client = transform.call(
        buildContext('client', addWatchFile),
        code,
        '/project/src/a.tsx',
      );
      const server = transform.call(
        buildContext('server', addWatchFile),
        code,
        '/project/src/a.tsx',
      );

      expect(client).not.toBeNull();
      expect(server).toBe(client);
      expect(addWatchFile).toHaveBeenCalledTimes(4);
    });

    it('returns the cached `null` for the same id and source when building', () => {
      const state = buildState('/project');
      state.command = 'build';
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;
      const addWatchFile = vi.fn();
      const code = `export const a = 'Hello';\n`;

      transform.call(
        buildContext('client', addWatchFile),
        code,
        '/project/src/a.tsx',
      );
      const result = transform.call(
        buildContext('server', addWatchFile),
        code,
        '/project/src/a.tsx',
      );

      expect(result).toBeNull();
      expect(state.transformCache.get('/project/src/a.tsx')?.result).toBeNull();
      expect(addWatchFile).not.toHaveBeenCalled();
    });

    it('transforms again when the source changes while building', () => {
      const state = buildState('/project');
      state.command = 'build';
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      const first = transform.call(
        buildContext('client', vi.fn()),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );
      const second = transform.call(
        buildContext('client', vi.fn()),
        `import { t } from 'yapyak';\nt('World');\n`,
        '/project/src/a.tsx',
      );

      expect(second?.code).toContain('World');
      expect(second).not.toBe(first);
    });

    it('transforms every call when serving', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;
      const code = `import { t } from 'yapyak';\nt('Hello');\n`;

      const first = transform.call(
        buildContext('client'),
        code,
        '/project/src/a.tsx',
      );
      const second = transform.call(
        buildContext('client'),
        code,
        '/project/src/a.tsx',
      );

      expect(second).toEqual(first);
      expect(second).not.toBe(first);
      expect(state.transformCache.size).toBe(0);
    });

    it('registers no watch file when serving', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;
      const addWatchFile = vi.fn();

      transform.call(
        buildContext('client', addWatchFile),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      expect(addWatchFile).not.toHaveBeenCalled();
    });

    it('throws when extraction reports an error diagnostic', () => {
      const state = buildState('/project');
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      expect(() =>
        transform.call(
          {
            error: (input: { message: string }): never => {
              throw new Error(input.message);
            },
          } as ThisParameterType<TransformFn>,
          `import { t } from 'yapyak';\nconst dynamic = 'Hello';\nexport const x = t(dynamic);\n`,
          '/project/src/a.tsx',
        ),
      ).toThrow(/dynamic template literal/);
    });

    it('records every subsequent error diagnostic', () => {
      const state = buildState('/project');
      const error = vi.fn();
      state.logger = {
        ...state.logger,
        error,
      };
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;

      expect(() =>
        transform.call(
          {
            error: (input: { message: string }): never => {
              throw new Error(input.message);
            },
          } as ThisParameterType<TransformFn>,
          `import { t } from 'yapyak';\nconst dynamic = 'Hello';\nexport const a = t(dynamic);\nexport const b = t(dynamic);\n`,
          '/project/src/a.tsx',
        ),
      ).toThrow(/dynamic template literal/);
      expect(error).toHaveBeenCalledOnce();
      expect(error).toHaveBeenCalledWith(expect.stringContaining('YAP0002'));
    });
  });

  describe('watchChange', () => {
    it('clears the transform cache when a locale file changes', () => {
      const state = buildState('/project');
      state.command = 'build';
      const plugin = createTransformPlugin(state);
      const transform = (plugin.transform as TransformObjectHook).handler;
      const watchChange = plugin.watchChange as WatchChangeFn;
      transform.call(
        buildContext('client', vi.fn()),
        `import { t } from 'yapyak';\nt('Hello');\n`,
        '/project/src/a.tsx',
      );

      watchChange('/project/locales/sv.json', {
        event: 'update',
      });

      expect(state.transformCache.size).toBe(0);
    });

    it('clears the locale data when a locale file changes', () => {
      const state = buildState('/project');
      state.command = 'build';
      const invalidateData = vi.fn();
      const invalidateStructure = vi.fn();
      state.resolver = {
        ...buildResolver(),
        invalidateData,
        invalidateStructure,
      };
      const plugin = createTransformPlugin(state);
      const watchChange = plugin.watchChange as WatchChangeFn;

      watchChange('/project/locales/sv.json', {
        event: 'update',
      });

      expect(invalidateData).toHaveBeenCalledOnce();
      expect(invalidateStructure).not.toHaveBeenCalled();
    });

    it('clears the locale structure when a locale file is added', () => {
      const state = buildState('/project');
      state.command = 'build';
      const invalidateData = vi.fn();
      const invalidateStructure = vi.fn();
      state.resolver = {
        ...buildResolver(),
        invalidateData,
        invalidateStructure,
      };
      const plugin = createTransformPlugin(state);
      const watchChange = plugin.watchChange as WatchChangeFn;

      watchChange('/project/locales/de.json', {
        event: 'create',
      });

      expect(invalidateStructure).toHaveBeenCalledOnce();
      expect(invalidateData).not.toHaveBeenCalled();
    });

    it('skips invalidation when serving', () => {
      const state = buildState('/project');
      const invalidateData = vi.fn();
      const invalidateStructure = vi.fn();
      state.resolver = {
        ...buildResolver(),
        invalidateData,
        invalidateStructure,
      };
      const plugin = createTransformPlugin(state);
      const watchChange = plugin.watchChange as WatchChangeFn;

      watchChange('/project/locales/sv.json', {
        event: 'update',
      });

      expect(invalidateData).not.toHaveBeenCalled();
      expect(invalidateStructure).not.toHaveBeenCalled();
    });

    it('skips invalidation for a file outside the locales directory', () => {
      const state = buildState('/project');
      state.command = 'build';
      const invalidateData = vi.fn();
      const invalidateStructure = vi.fn();
      state.resolver = {
        ...buildResolver(),
        invalidateData,
        invalidateStructure,
      };
      const plugin = createTransformPlugin(state);
      const watchChange = plugin.watchChange as WatchChangeFn;

      watchChange('/project/src/a.tsx', {
        event: 'update',
      });

      expect(invalidateData).not.toHaveBeenCalled();
      expect(invalidateStructure).not.toHaveBeenCalled();
    });
  });
});
