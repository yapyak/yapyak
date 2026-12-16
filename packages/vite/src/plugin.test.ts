import type { ResolvedConfig } from 'vite';
import type { TransformFileResult } from 'yapyak/compiler/internal';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { yapyak } from './plugin';
import { EventEmitter } from 'node:events';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';

type SourceMap = TransformFileResult['map'];

describe('yapyak', () => {
  let root: string;
  let localePath: string;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'yapyak-vite-'));
    mkdirSync(join(root, 'src'), {
      recursive: true,
    });
    mkdirSync(join(root, 'locales'), {
      recursive: true,
    });
    localePath = join(root, 'locales', 'sv.json');
  });

  afterEach(() => {
    vi.useRealTimers();
    rmSync(root, {
      force: true,
      recursive: true,
    });
  });

  describe('build mode', () => {
    beforeEach(() => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const a = () => t('Hello');\nexport const b = () => t('World');\n",
      );
    });

    it('preserves locale files when running `vite build`', async () => {
      const existing = {
        'src/a.tsx': {
          Hello: 'Hej',
          World: 'Världen',
        },
      };
      writeFileSync(localePath, JSON.stringify(existing, null, 2));
      const before = readFileSync(localePath, 'utf8');

      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      invokeBuildStart(plugin);

      const after = readFileSync(localePath, 'utf8');
      expect(after).toBe(before);
    });

    it('writes no missing locale file when running `vite build`', async () => {
      writeFileSync(join(root, 'locales', 'en.json'), '{}');

      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      invokeBuildStart(plugin);

      expect(() => readFileSync(join(root, 'locales', 'sv.json'))).toThrow();
    });
  });

  describe('dev mode', () => {
    it('writes locale entry when adding a file with `t()` calls', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newFile = join(root, 'src', 'b.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      watcher.emit('add', newFile);
      await vi.advanceTimersByTimeAsync(60);

      const after = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(after['src/b.tsx']).toEqual({
        Hello: '',
      });
    });

    it('clears locale entries when removing a file', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      writeFileSync(
        join(root, 'src', 'b.tsx'),
        "import { t } from 'yapyak';\nexport const y = () => t('World');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Hello: 'Hej',
          },
          'src/b.tsx': {
            World: 'Världen',
          },
        }),
      );
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      rmSync(join(root, 'src', 'a.tsx'));
      watcher.emit('unlink', join(root, 'src', 'a.tsx'));
      await vi.advanceTimersByTimeAsync(60);

      const after = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(after['src/a.tsx']).toBeUndefined();
      expect(after['src/b.tsx']).toEqual({
        World: 'Världen',
      });
    });

    it('syncs once for many simultaneous add events', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      for (let index = 0; index < 5; index++) {
        const filePath = join(root, 'src', `f${index}.tsx`);
        writeFileSync(
          filePath,
          `import { t } from 'yapyak';\nexport const x = () => t('M${index}');\n`,
        );
        watcher.emit('add', filePath);
      }

      const mid = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(
        Object.keys(mid).filter((k) => k.startsWith('src/f')),
      ).toHaveLength(0);

      await vi.advanceTimersByTimeAsync(60);

      const after = JSON.parse(readFileSync(localePath, 'utf8'));
      const newFileIds = Object.keys(after).filter((k) =>
        k.startsWith('src/f'),
      );
      expect(newFileIds).toHaveLength(5);
    });

    it('notifies the client of a full reload when adding a locale file', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newLocale = join(root, 'locales', 'fr.json');
      writeFileSync(newLocale, '{}');
      watcher.emit('add', newLocale);
      await vi.advanceTimersByTimeAsync(60);

      expect(send).toHaveBeenCalledWith({
        type: 'full-reload',
      });
    });

    it('notifies the client of a full reload when removing a locale file', async () => {
      writeFileSync(join(root, 'locales', 'fr.json'), '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const removed = join(root, 'locales', 'fr.json');
      rmSync(removed);
      watcher.emit('unlink', removed);
      await vi.advanceTimersByTimeAsync(60);

      expect(send).toHaveBeenCalledWith({
        type: 'full-reload',
      });
    });

    it('invalidates every module when adding a locale file', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const invalidateAll = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.moduleGraph.invalidateAll = invalidateAll;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newLocale = join(root, 'locales', 'fr.json');
      writeFileSync(newLocale, '{}');
      watcher.emit('add', newLocale);
      await vi.advanceTimersByTimeAsync(60);

      expect(invalidateAll).toHaveBeenCalled();
    });

    it('invalidates every module when removing a locale file', async () => {
      writeFileSync(join(root, 'locales', 'fr.json'), '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const invalidateAll = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.moduleGraph.invalidateAll = invalidateAll;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const removed = join(root, 'locales', 'fr.json');
      rmSync(removed);
      watcher.emit('unlink', removed);
      await vi.advanceTimersByTimeAsync(60);

      expect(invalidateAll).toHaveBeenCalled();
    });

    it('emits no `yapyak:patch` event when adding a locale file', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Hello: 'Hej',
          },
        }),
      );
      watcher.emit('add', localePath);
      await vi.advanceTimersByTimeAsync(60);

      for (const call of send.mock.calls) {
        const payload = call[0];
        if (payload && typeof payload === 'object' && 'event' in payload) {
          expect(payload.event).not.toBe('yapyak:patch');
        }
      }
    });

    it('blocks notification for non-`.json` files in the locales directory', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const readme = join(root, 'locales', 'README.md');
      writeFileSync(readme, '# Locales');
      watcher.emit('add', readme);
      await vi.advanceTimersByTimeAsync(60);

      expect(send).not.toHaveBeenCalled();
    });

    it('writes empty stubs without translating when adding a locale file', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newLocale = join(root, 'locales', 'fr.json');
      writeFileSync(newLocale, '{}');
      watcher.emit('add', newLocale);
      await vi.advanceTimersByTimeAsync(60);

      const after = JSON.parse(readFileSync(newLocale, 'utf8'));
      expect(after).toEqual({
        'src/a.tsx': {
          Hello: '',
        },
      });
    });

    it('emits a `yapyak:patch` event when editing a locale file', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Hello: 'Hej',
          },
        }),
      );
      watcher.emit('change', localePath);
      await vi.advanceTimersByTimeAsync(60);

      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            patches: expect.arrayContaining([
              expect.objectContaining({
                fileId: 'src/a.tsx',
                locale: 'sv',
                value: 'Hej',
              }),
            ]),
          }),
          event: 'yapyak:patch',
          type: 'custom',
        }),
      );
    });

    it('invalidates every module graph when a locale file is edited', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      const sourceFile = join(root, 'src', 'a.tsx');
      const sourceModule: MockModule = {
        file: sourceFile,
        importers: new Set(),
        url: '/src/a.tsx',
      };
      const ssrSend = vi.fn();
      const ssrInvalidate = vi.fn();
      const clientSend = vi.fn();
      const clientInvalidate = vi.fn();
      server.environments.ssr = {
        hot: {
          send: ssrSend,
        },
        moduleGraph: {
          getModulesByFile: (file: string) =>
            file === sourceFile
              ? new Set([
                  sourceModule,
                ])
              : undefined,
          invalidateModule: ssrInvalidate,
        },
        name: 'ssr',
      };
      server.environments.client = {
        hot: {
          send: clientSend,
        },
        moduleGraph: {
          getModulesByFile: (file: string) =>
            file === sourceFile
              ? new Set([
                  sourceModule,
                ])
              : undefined,
          invalidateModule: clientInvalidate,
        },
        name: 'client',
      };
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Hello: 'Hej',
          },
        }),
      );
      watcher.emit('change', localePath);
      await vi.advanceTimersByTimeAsync(60);

      expect(ssrInvalidate).toHaveBeenCalledWith(sourceModule);
      expect(clientInvalidate).toHaveBeenCalledWith(sourceModule);
      expect(ssrSend).not.toHaveBeenCalled();
      expect(clientSend).not.toHaveBeenCalled();
    });

    it('emits a `full-reload` for a `skipHmrCallback` processor file and refuses to emit a patch', async () => {
      writeFileSync(localePath, '{}');
      writeFileSync(
        join(root, 'yapyak.config.ts'),
        `export default { processors: [{ extensions: ['.astro'], id: 'astro', skipHmrCallback: true }] };\n`,
      );
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      const astroPath = join(root, 'src', 'pages', 'index.astro');
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      writeFileSync(
        localePath,
        JSON.stringify({
          'src/pages/index.astro': {
            Hello: 'Hej',
          },
        }),
      );
      watcher.emit('change', localePath);
      await vi.advanceTimersByTimeAsync(60);

      expect(send).toHaveBeenCalledWith({
        path: astroPath,
        type: 'full-reload',
      });
      for (const call of send.mock.calls) {
        const payload = call[0];
        if (payload && typeof payload === 'object' && 'event' in payload) {
          expect(payload.event).not.toBe('yapyak:patch');
        }
      }
    });

    it('blocks reload for non-locale files', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const reloadModule = vi.fn(() => Promise.resolve());
      const sourcePath = join(root, 'src', 'a.tsx');
      const server = createMockServer(createMockWatcher());
      server.reloadModule = reloadModule;
      server.moduleGraph.idToModuleMap.set('m1', {
        file: sourcePath,
        url: '/src/foo.tsx',
      });
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const otherPath = join(root, 'src', 'a.tsx');
      writeFileSync(otherPath, 'x');
      watcher.emit('change', otherPath);
      await vi.advanceTimersByTimeAsync(60);

      expect(reloadModule).not.toHaveBeenCalled();
    });

    it('blocks reload for non-candidate modules in the graph', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const reloadModule = vi.fn(() => Promise.resolve());
      const server = createMockServer(createMockWatcher());
      server.reloadModule = reloadModule;
      server.moduleGraph.idToModuleMap.set('m1', {
        file: join(root, 'src', 'styles.css'),
        url: '/src/styles.css',
      });
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      watcher.emit('change', localePath);
      await vi.advanceTimersByTimeAsync(60);

      expect(reloadModule).not.toHaveBeenCalled();
    });

    it('blocks notification for nested locale paths', async () => {
      mkdirSync(join(root, 'locales', 'sub'), {
        recursive: true,
      });
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const nested = join(root, 'locales', 'sub', 'fr.json');
      writeFileSync(nested, '{}');
      watcher.emit('add', nested);
      await vi.advanceTimersByTimeAsync(60);

      expect(send).not.toHaveBeenCalled();
    });

    it('clears the file entry when the added file is removed before flush', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newFile = join(root, 'src', 'b.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      watcher.emit('add', newFile);
      rmSync(newFile);
      await vi.advanceTimersByTimeAsync(60);

      const after = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(after['src/b.tsx']).toBeUndefined();
    });

    it('notifies the server when the config file changes', async () => {
      writeFileSync(
        join(root, 'yapyak.config.ts'),
        'export default { defaultLocale: "en" };\n',
      );
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      const restart = vi.fn(() => Promise.resolve());
      const server = createMockServer(createMockWatcher());
      server.restart = restart;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      watcher.emit('change', join(root, 'yapyak.config.ts'));

      expect(restart).toHaveBeenCalledTimes(1);
    });

    it('warns when an added locale file uses an invalid code', async () => {
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const invalidLocale = join(root, 'locales', '1234.json');
      writeFileSync(invalidLocale, '{}');
      watcher.emit('add', invalidLocale);
      await vi.advanceTimersByTimeAsync(60);

      expect(warnings.some((message) => message.includes('1234'))).toBe(true);
    });

    it('clears pending timers on `buildEnd`', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      const before = readFileSync(localePath, 'utf8');

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newSource = join(root, 'src', 'b.tsx');
      writeFileSync(
        newSource,
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      watcher.emit('add', newSource);

      invokeBuildEnd(plugin);
      await vi.advanceTimersByTimeAsync(60);

      const after = readFileSync(localePath, 'utf8');
      expect(after).toBe(before);
    });

    it('writes no locale entry when adding a file without `t()` calls', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newFile = join(root, 'src', 'b.tsx');
      writeFileSync(newFile, 'export const x = 1;\n');
      watcher.emit('add', newFile);
      await vi.advanceTimersByTimeAsync(60);

      const after = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(after['src/b.tsx']).toBeUndefined();
    });

    it('warns when a changed locale file is corrupt', async () => {
      writeFileSync(localePath, '{}');
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      writeFileSync(localePath, '{');
      watcher.emit('change', localePath);
      await vi.advanceTimersByTimeAsync(60);

      expect(
        warnings.some((message) =>
          message.includes('Failed to parse locale file'),
        ),
      ).toBe(true);
    });

    it('warns when an added locale file is corrupt', async () => {
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const newLocale = join(root, 'locales', 'fr.json');
      writeFileSync(newLocale, '{');
      watcher.emit('add', newLocale);
      await vi.advanceTimersByTimeAsync(60);

      expect(
        warnings.some((message) =>
          message.includes('Failed to parse locale file'),
        ),
      ).toBe(true);
    });

    it('warns with a suggestion when an added locale file uses a near-miss code', async () => {
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      const invalidLocale = join(root, 'locales', 'sv_SE.json');
      writeFileSync(invalidLocale, '{}');
      watcher.emit('add', invalidLocale);
      await vi.advanceTimersByTimeAsync(60);

      expect(
        warnings.some((message) => message.includes("Did you mean 'sv'?")),
      ).toBe(true);
    });

    it('blocks reload when removing a non-candidate file', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      vi.useFakeTimers();
      const send = vi.fn();
      const invalidateAll = vi.fn();
      const server = createMockServer(createMockWatcher());
      server.ws.send = send;
      server.moduleGraph.invalidateAll = invalidateAll;
      invokeConfigureServer(plugin, server);
      const watcher = server.watcher;

      watcher.emit('unlink', join(root, 'src', 'styles.css'));
      await vi.advanceTimersByTimeAsync(60);

      expect(send).not.toHaveBeenCalled();
      expect(invalidateAll).not.toHaveBeenCalled();
    });
  });

  describe('auto-translate threshold', () => {
    function writeConfig(opts: {
      failing?: boolean;
      threshold?: number;
    }): void {
      const thresholdLine =
        opts.threshold === undefined
          ? ''
          : `  autoTranslateThreshold: ${opts.threshold},`;
      const batchBody = opts.failing
        ? '      throw new Error("translator-boom");'
        : '      return reqs.map((r) => map[r.source] ?? r.source);';
      const config = [
        "const map = { Hello: 'Hej', World: 'Världen', Save: 'Spara' };",
        'const translator = Object.assign(',
        '  async (req) => map[req.source] ?? req.source,',
        '  {',
        "    id: 'test',",
        '    async batch(reqs) {',
        batchBody,
        '    },',
        '  },',
        ');',
        'export default {',
        thresholdLine,
        '  translator,',
        '};',
      ].join('\n');
      writeFileSync(join(root, 'yapyak.config.ts'), config);
    }

    it('writes translations when new strings stay under the threshold', async () => {
      writeFileSync(localePath, '{}');
      writeConfig({});
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);

      const newFile = join(root, 'src', 'a.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      server.watcher.emit('add', newFile);

      await vi.waitFor(
        () => {
          const localeJson = JSON.parse(readFileSync(localePath, 'utf8'));
          expect(localeJson['src/a.tsx']?.Hello).toBe('Hej');
        },
        {
          interval: 20,
          timeout: 2000,
        },
      );
    });

    it('blocks auto-translate when new strings exceed the threshold', async () => {
      writeFileSync(localePath, '{}');
      writeConfig({
        threshold: 1,
      });
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);

      const newFile = join(root, 'src', 'a.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const a = () => t('Hello');\nexport const b = () => t('World');\n",
      );
      server.watcher.emit('add', newFile);

      await vi.waitFor(
        () => {
          const localeJson = JSON.parse(readFileSync(localePath, 'utf8'));
          expect(localeJson['src/a.tsx']).toBeDefined();
        },
        {
          interval: 20,
          timeout: 2000,
        },
      );
      await new Promise((resolve) => setTimeout(resolve, 100));

      const localeJson = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(localeJson['src/a.tsx']).toEqual({
        Hello: '',
        World: '',
      });
    });

    it('warns when the translator throws during auto-translate', async () => {
      writeFileSync(localePath, '{}');
      writeConfig({
        failing: true,
      });
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);

      const newFile = join(root, 'src', 'a.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      server.watcher.emit('add', newFile);

      await vi.waitFor(
        () => {
          expect(
            warnings.some((message) => message.includes('translation failed')),
          ).toBe(true);
        },
        {
          interval: 20,
          timeout: 2000,
        },
      );
    });

    it('warns about a batch failure when many sources in one file fail', async () => {
      writeFileSync(localePath, '{}');
      writeConfig({
        failing: true,
      });
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);

      const newFile = join(root, 'src', 'a.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const a = t('Hello');\nexport const b = t('World');\nexport const c = t('Save');\n",
      );
      server.watcher.emit('add', newFile);

      await vi.waitFor(
        () => {
          expect(
            warnings.some((message) => message.includes('batch failed')),
          ).toBe(true);
        },
        {
          interval: 20,
          timeout: 2000,
        },
      );
    });

    it('warns about a batch failure across many files when sources span them', async () => {
      writeFileSync(localePath, '{}');
      writeConfig({
        failing: true,
      });
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const a = t('Hello');\n",
      );
      writeFileSync(
        join(root, 'src', 'b.tsx'),
        "import { t } from 'yapyak';\nexport const b = t('World');\n",
      );
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);

      await vi.waitFor(
        () => {
          expect(
            warnings.some((message) => message.includes('across 2 files')),
          ).toBe(true);
        },
        {
          interval: 20,
          timeout: 2000,
        },
      );
    });

    it('blocks auto-translate when the threshold is `0`', async () => {
      writeFileSync(localePath, '{}');
      writeConfig({
        threshold: 0,
      });
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      const server = createMockServer(createMockWatcher());
      invokeConfigureServer(plugin, server);

      const newFile = join(root, 'src', 'a.tsx');
      writeFileSync(
        newFile,
        "import { t } from 'yapyak';\nexport const x = () => t('Hello');\n",
      );
      server.watcher.emit('add', newFile);

      await vi.waitFor(
        () => {
          const localeJson = JSON.parse(readFileSync(localePath, 'utf8'));
          expect(localeJson['src/a.tsx']).toBeDefined();
        },
        {
          interval: 20,
          timeout: 2000,
        },
      );
      await new Promise((resolve) => setTimeout(resolve, 100));

      const localeJson = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(localeJson['src/a.tsx']).toEqual({
        Hello: '',
      });
    });
  });

  describe('fixedLocale', () => {
    beforeEach(() => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const a = () => t('Hello');\n",
      );
      writeFileSync(
        join(root, 'locales', 'sv.json'),
        JSON.stringify({
          'src/a.tsx': {
            Hello: 'Hej',
          },
        }),
      );
      writeFileSync(join(root, 'locales', 'en.json'), '{}');
    });

    it('accepts a fixedLocale that exists in the project', async () => {
      const plugin = yapyak({
        fixedLocale: 'sv',
      });
      await expect(
        invokeConfigResolved(plugin, root, 'build'),
      ).resolves.toBeUndefined();
    });

    it('throws when fixedLocale is not in the project locales', async () => {
      const plugin = yapyak({
        fixedLocale: 'fr',
      });
      await expect(invokeConfigResolved(plugin, root, 'build')).rejects.toThrow(
        /fixedLocale 'fr' is not configured/,
      );
    });

    it('throws when fixedLocale is an empty string', async () => {
      const plugin = yapyak({
        fixedLocale: '',
      });
      await expect(invokeConfigResolved(plugin, root, 'build')).rejects.toThrow(
        /fixedLocale '' is not configured/,
      );
    });

    it('treats undefined as no fixedLocale (default behavior)', async () => {
      const plugin = yapyak({});
      await expect(
        invokeConfigResolved(plugin, root, 'build'),
      ).resolves.toBeUndefined();
    });

    it('rewrites `t()` to the locale literal when fixedLocale is set', async () => {
      const plugin = yapyak({
        fixedLocale: 'sv',
      });
      await invokeConfigResolved(plugin, root, 'build');
      const output = await invokeTransform(plugin, join(root, 'src', 'a.tsx'));
      expect(output).toContain('Hej');
      expect(output).not.toContain('_pick');
    });

    it('leaves `_pick` in place when fixedLocale is not set', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const output = await invokeTransform(plugin, join(root, 'src', 'a.tsx'));
      expect(output).toContain('_pick');
    });

    it('emits the fixed locale as the runtime default locale', async () => {
      const plugin = yapyak({
        fixedLocale: 'sv',
      });
      await invokeConfigResolved(plugin, root, 'build');
      const result = invokeLoad(plugin, '\0yapyak:runtime');
      expect(result).toContain('export const LOCALES = ["sv"];');
      expect(result).toContain('export const DEFAULT_LOCALE = "sv";');
    });

    it('emits a single-locale catalog for a plural call site when fixedLocale is set', async () => {
      writeFileSync(
        join(root, 'src', 'b.tsx'),
        "import { t } from 'yapyak';\nexport const b = (count: number) => t('You have {count, plural, one {# item} other {# items}}', { count });\n",
      );
      const plugin = yapyak({
        fixedLocale: 'sv',
      });
      await invokeConfigResolved(plugin, root, 'build');
      const output = await invokeTransform(plugin, join(root, 'src', 'b.tsx'));
      expect(output).toContain('_pick');
      expect(output).toContain('{ sv: [');
      expect(output).not.toContain('en:');
    });
  });

  describe('sourcemap', () => {
    beforeEach(() => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const a = () => t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
    });

    it('emits sources as the absolute file path', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const filePath = join(root, 'src', 'a.tsx');
      const map = await invokeTransformMap(plugin, filePath);
      expect(map?.sources).toEqual([
        filePath.replaceAll('\\', '/'),
      ]);
    });
  });

  describe('context disambiguation', () => {
    it('emits the context-disambiguated translation when source uses `t.as()`', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = t.as('button', 'Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: {
              button: 'Spara',
            },
          },
        }),
      );

      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const output = await invokeTransform(plugin, join(root, 'src', 'a.tsx'));

      expect(output).toContain('Spara');
    });

    it('emits the plain translation when source has no context', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = t('Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
          },
        }),
      );

      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const output = await invokeTransform(plugin, join(root, 'src', 'a.tsx'));

      expect(output).toContain('Spara');
    });

    it('emits the source verbatim when the context key is missing from the catalog', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = t.as('button', 'Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
          },
        }),
      );

      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const output = await invokeTransform(plugin, join(root, 'src', 'a.tsx'));

      expect(output).not.toContain('Spara');
    });
  });

  describe('plugin hooks', () => {
    it('builds a `config` with `yapyak/runtime` excluded from `optimizeDeps`', async () => {
      const plugin = yapyak();
      const result = await invokeConfig(plugin, root);
      expect(result.optimizeDeps?.exclude).toContain('yapyak/runtime');
    });

    it('builds a `config` with the runtime core excluded from `optimizeDeps`', async () => {
      const plugin = yapyak();
      const result = await invokeConfig(plugin, root);
      expect(result.optimizeDeps?.exclude).toEqual(
        expect.arrayContaining([
          'yapyak',
          'yapyak/internal',
        ]),
      );
    });

    it('builds a `config` with each processor runtime module excluded', async () => {
      writeFileSync(
        join(root, 'yapyak.config.ts'),
        `export default { processors: [{ extensions: ['.tsx'], id: 'react', runtime: { module: '@yapyak/react/internal' } }] };\n`,
      );
      const plugin = yapyak();
      const result = await invokeConfig(plugin, root);
      expect(result.optimizeDeps?.exclude).toContain('@yapyak/react/internal');
    });

    it('builds a `config` with `yapyak/runtime` kept in SSR no-external', async () => {
      const plugin = yapyak();
      const result = await invokeConfig(plugin, root);
      expect(result.ssr?.noExternal).toBeDefined();
    });

    it('resolves `yapyak/runtime` to the virtual id', () => {
      const plugin = yapyak();
      expect(invokeResolveId(plugin, 'yapyak/runtime')).toBe(
        '\0yapyak:runtime',
      );
    });

    it('returns `null` for `resolveId` on an unrelated module', () => {
      const plugin = yapyak();
      expect(invokeResolveId(plugin, 'react')).toBeNull();
    });

    it('loads the resolved runtime virtual id with the runtime constants', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      const result = invokeLoad(plugin, '\0yapyak:runtime');
      expect(result).toContain('export const');
    });

    it('returns `null` for `load` on an unrelated id', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      expect(invokeLoad(plugin, '/some/other/id.ts')).toBeNull();
    });

    it('returns `null` for `transform` on a non-candidate file', async () => {
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const result = await invokeTransformRaw(
        plugin,
        '\0virtual-module',
        'export const x = 1;',
      );
      expect(result).toBeNull();
    });

    it('returns `null` for `transform` when source has no `t()` calls', async () => {
      writeFileSync(join(root, 'src', 'plain.tsx'), 'export const x = 1;\n');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      const filePath = join(root, 'src', 'plain.tsx');
      const result = await invokeTransformRaw(
        plugin,
        filePath,
        readFileSync(filePath, 'utf8'),
      );
      expect(result).toBeNull();
    });

    it('blocks an initial scan in build mode on `buildStart`', async () => {
      writeFileSync(
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'build');
      invokeBuildStart(plugin);
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toBeUndefined();
    });

    it('warns when `resolve.external` is `true` for a server environment', async () => {
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {
          ssr: {
            consumer: 'server',
            resolve: {
              external: true,
            },
          },
        },
        logger,
        root,
      } as unknown as ResolvedConfig);
      expect(warnings.some((line) => line.includes('resolve.external'))).toBe(
        true,
      );
    });

    it('replaces `resolve.external` of a server environment with only the non-yapyak entries', async () => {
      const resolve = {
        external: [
          'react',
          'yapyak',
          '@yapyak/react',
          'lodash',
        ],
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {
          ssr: {
            consumer: 'server',
            resolve,
          },
        },
        logger: createSilentLogger(),
        root,
      } as unknown as ResolvedConfig);
      expect(resolve.external).toEqual([
        'react',
        'lodash',
      ]);
    });

    it('preserves `resolve.external` of a client environment', async () => {
      const resolve = {
        external: [
          'yapyak',
        ],
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {
          client: {
            consumer: 'client',
            resolve,
          },
        },
        logger: createSilentLogger(),
        root,
      } as unknown as ResolvedConfig);
      expect(resolve.external).toEqual([
        'yapyak',
      ]);
    });

    it('refuses to mutate the original `resolve.external` array supplied by the user', async () => {
      const external = [
        'react',
        'yapyak',
        '@yapyak/react',
        'lodash',
      ];
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {
          ssr: {
            consumer: 'server',
            resolve: {
              external,
            },
          },
        },
        logger: createSilentLogger(),
        root,
      } as unknown as ResolvedConfig);
      expect(external).toEqual([
        'react',
        'yapyak',
        '@yapyak/react',
        'lodash',
      ]);
    });

    it('throws when `fixedLocale` is not in the discovered locales', async () => {
      writeFileSync(join(root, 'locales', 'en.json'), '{}');
      const plugin = yapyak({
        fixedLocale: 'de',
      });
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await expect(
        (hook as (config: ResolvedConfig) => unknown).call(plugin, {
          command: 'build',
          environments: {},
          logger: createSilentLogger(),
          root,
        } as ResolvedConfig),
      ).rejects.toThrow(/fixedLocale 'de' is not configured/);
    });

    it('warns when discovered locales include an invalid code', async () => {
      writeFileSync(join(root, 'locales', 'en.json'), '{}');
      writeFileSync(join(root, 'locales', '1234.json'), '{}');
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);

      expect(warnings.some((message) => message.includes('1234'))).toBe(true);
    });
  });

  describe('hotUpdate', () => {
    it('returns early when the changed file is not a candidate', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      const before = readFileSync(localePath, 'utf8');
      await invokeHandleHotUpdate(plugin, join(root, 'src', 'static.css'), 'x');
      const after = readFileSync(localePath, 'utf8');
      expect(after).toBe(before);
    });

    it('returns early when the messages are unchanged', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      const source =
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n";
      writeFileSync(filePath, source);
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      const before = readFileSync(localePath, 'utf8');
      await invokeHandleHotUpdate(plugin, filePath, source);
      const after = readFileSync(localePath, 'utf8');
      expect(after).toBe(before);
    });

    it('clears the file entry when the changed file no longer has `t()` calls', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "export const x = 'static';\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toBeUndefined();
    });

    it('writes the new file entry when the messages change', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('World');\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        World: '',
      });
    });

    it('migrates the translation when a source string is edited in place', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
          },
        }),
      );
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save changes');\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        'Save changes': 'Spara',
      });
    });

    it('migrates every project locale when `fixedLocale` is set', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
          },
        }),
      );
      writeFileSync(
        join(root, 'locales', 'de.json'),
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Speichern',
          },
        }),
      );
      const plugin = yapyak({
        fixedLocale: 'sv',
      });
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save changes');\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        'Save changes': 'Spara',
      });
      const de = JSON.parse(
        readFileSync(join(root, 'locales', 'de.json'), 'utf8'),
      );
      expect(de['src/a.tsx']).toEqual({
        'Save changes': 'Speichern',
      });
    });

    it('migrates every project locale when `fixedLocale` is the default locale', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
          },
        }),
      );
      const plugin = yapyak({
        fixedLocale: 'en',
      });
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save changes');\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        'Save changes': 'Spara',
      });
    });

    it('returns an empty module list when a candidate file is deleted', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      const hook = findHook(plugin, 'hotUpdate');
      const result = await (
        hook as (ctx: {
          file: string;
          read: () => Promise<string>;
          type: string;
        }) => Promise<unknown>
      ).call(plugin, {
        file: filePath,
        read: () => Promise.resolve(''),
        type: 'delete',
      });

      expect(result).toEqual([]);
    });

    it('returns `undefined` when a candidate file is created', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);

      const hook = findHook(plugin, 'hotUpdate');
      const result = await (
        hook as (ctx: {
          file: string;
          read: () => Promise<string>;
          type: string;
        }) => Promise<unknown>
      ).call(plugin, {
        file: filePath,
        read: () => Promise.resolve(''),
        type: 'create',
      });

      expect(result).toBeUndefined();
    });

    it('writes the file entry for a file missing from the scan', async () => {
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      await invokeHandleHotUpdate(
        plugin,
        join(root, 'src', 'a.tsx'),
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        Hello: '',
      });
    });

    it('warns when a rename target already holds a translation', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save');\n",
      );
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
          },
        }),
      );
      const warnings: string[] = [];
      const logger = createSilentLogger();
      logger.warn = (message: string) => {
        warnings.push(message);
      };
      const plugin = yapyak();
      const hook = findHook(plugin, 'configResolved');
      if (typeof hook !== 'function') {
        throw new Error('missing');
      }
      await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
        command: 'serve',
        environments: {},
        logger,
        root,
      } as ResolvedConfig);
      invokeBuildStart(plugin);
      writeFileSync(
        localePath,
        JSON.stringify({
          'src/a.tsx': {
            Save: 'Spara',
            'Save changes': 'Spara ändringar',
          },
        }),
      );
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Save changes');\n",
      );
      expect(
        warnings.some((message) =>
          message.includes("rename 'Save' → 'Save changes' skipped for 'sv'"),
        ),
      ).toBe(true);
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        'Save changes': 'Spara ändringar',
      });
    });

    it('writes the file entry when a `t()` call moves to a new line', async () => {
      const filePath = join(root, 'src', 'a.tsx');
      writeFileSync(
        filePath,
        "import { t } from 'yapyak';\nexport const x = t('Hello');\n",
      );
      writeFileSync(localePath, '{}');
      const plugin = yapyak();
      await invokeConfigResolved(plugin, root, 'serve');
      invokeBuildStart(plugin);
      writeFileSync(localePath, '{}');
      await invokeHandleHotUpdate(
        plugin,
        filePath,
        "import { t } from 'yapyak';\n\nexport const x = t('Hello');\n",
      );
      const sv = JSON.parse(readFileSync(localePath, 'utf8'));
      expect(sv['src/a.tsx']).toEqual({
        Hello: '',
      });
    });
  });
});

type YapyakPlugin = ReturnType<typeof yapyak>;

type PluginHookName =
  | 'buildEnd'
  | 'buildStart'
  | 'config'
  | 'configResolved'
  | 'configureServer'
  | 'hotUpdate'
  | 'load'
  | 'resolveId'
  | 'transform';

function findHook(plugin: YapyakPlugin, hookName: PluginHookName): unknown {
  for (const sub of plugin) {
    const value = sub[hookName];
    if (value !== undefined) {
      return value;
    }
  }
  throw new Error(`${hookName} hook missing`);
}

async function invokeConfigResolved(
  plugin: YapyakPlugin,
  root: string,
  command: 'build' | 'serve',
): Promise<void> {
  const hook = findHook(plugin, 'configResolved');
  await (hook as (config: ResolvedConfig) => unknown).call(plugin, {
    command,
    environments: {},
    logger: createSilentLogger(),
    root,
  } as unknown as ResolvedConfig);
}

function createSilentLogger(): ResolvedConfig['logger'] {
  const noop = (): void => undefined;
  return {
    clearScreen: noop,
    error: noop,
    hasErrorLogged: () => false,
    hasWarned: false,
    info: noop,
    warn: noop,
    warnOnce: noop,
  };
}

type TransformHookFn = (
  this: {
    error: (message: string) => void;
  },
  code: string,
  id: string,
) =>
  | {
      code: string;
      map?: SourceMap | null;
    }
  | null
  | Promise<{
      code: string;
      map?: SourceMap | null;
    } | null>;

function findTransformHook(plugin: YapyakPlugin): TransformHookFn {
  const sub = plugin.find((entry) => entry.name === 'yapyak:transform');
  if (!sub || typeof sub.transform !== 'object') {
    throw new Error('yapyak:transform transform hook missing');
  }
  return sub.transform.handler as TransformHookFn;
}

const TRANSFORM_HOOK_CONTEXT = {
  addWatchFile: (): void => {},
  error: (message: string): never => {
    throw new Error(message);
  },
};

async function invokeTransform(
  plugin: YapyakPlugin,
  filePath: string,
): Promise<string> {
  const transform = findTransformHook(plugin);
  const code = readFileSync(filePath, 'utf8');
  const result = await transform.call(TRANSFORM_HOOK_CONTEXT, code, filePath);
  return result?.code ?? code;
}

async function invokeTransformMap(
  plugin: YapyakPlugin,
  filePath: string,
): Promise<SourceMap | undefined> {
  const transform = findTransformHook(plugin);
  const code = readFileSync(filePath, 'utf8');
  const result = await transform.call(TRANSFORM_HOOK_CONTEXT, code, filePath);
  return result?.map ?? undefined;
}

function invokeBuildStart(plugin: YapyakPlugin): void {
  const hook = findHook(plugin, 'buildStart');
  (hook as () => void).call(plugin);
}

async function invokeConfig(
  plugin: YapyakPlugin,
  root: string,
): Promise<{
  optimizeDeps?: {
    exclude?: string[];
  };
  ssr?: {
    noExternal?: unknown;
  };
}> {
  const hook = findHook(plugin, 'config');
  return await (
    hook as (userConfig: { root: string }) => Promise<{
      optimizeDeps?: {
        exclude?: string[];
      };
      ssr?: {
        noExternal?: unknown;
      };
    }>
  ).call(plugin, {
    root,
  });
}

function invokeResolveId(plugin: YapyakPlugin, id: string): string | null {
  const hook = findHook(plugin, 'resolveId');
  return (
    hook as {
      handler: (id: string) => string | null;
    }
  ).handler.call(plugin, id);
}

function invokeLoad(plugin: YapyakPlugin, id: string): string | null {
  const hook = findHook(plugin, 'load');
  return (
    hook as {
      handler: (id: string) => string | null;
    }
  ).handler.call(plugin, id);
}

async function invokeTransformRaw(
  plugin: YapyakPlugin,
  filePath: string,
  code: string,
): Promise<{
  code: string;
  map?: SourceMap | null;
} | null> {
  if (isAbsolute(filePath)) {
    writeFileSync(filePath, code);
  }
  const transform = findTransformHook(plugin);
  return (await transform.call(TRANSFORM_HOOK_CONTEXT, code, filePath)) ?? null;
}

function invokeBuildEnd(plugin: YapyakPlugin): void {
  const hook = findHook(plugin, 'buildEnd');
  (hook as () => void).call(plugin);
}

async function invokeHandleHotUpdate(
  plugin: YapyakPlugin,
  file: string,
  code: string,
): Promise<void> {
  const hook = findHook(plugin, 'hotUpdate');
  await (
    hook as (ctx: {
      file: string;
      read: () => Promise<string>;
    }) => Promise<void>
  ).call(plugin, {
    file,
    read: () => Promise.resolve(code),
  });
}

interface MockWatcher extends EventEmitter {
  add(path: string): void;
}

type MockModule = {
  file: string | null;
  importers?: Set<MockModule>;
  url: string;
};

type MockMessage = {
  data: Record<string, unknown>;
  event: string;
  type: string;
};

type MockServer = {
  environments: Record<string, MockEnvironment>;
  moduleGraph: {
    getModuleById: (id: string) => MockModule | undefined;
    getModulesByFile: (file: string) => Set<MockModule> | undefined;
    idToModuleMap: Map<unknown, MockModule>;
    invalidateAll: () => void;
    invalidateModule: (mod: MockModule) => void;
  };
  reloadModule: (mod: unknown) => Promise<void>;
  restart: () => Promise<void>;
  watcher: MockWatcher;
  ws: {
    send: (message: MockMessage) => void;
  };
};

type MockEnvironment = {
  hot: {
    send: (message: MockMessage) => void;
  };
  moduleGraph: {
    getModulesByFile: (file: string) => Set<MockModule> | undefined;
    invalidateModule: (mod: MockModule) => void;
  };
  name: string;
};

function createMockEnvironment(name: string): MockEnvironment {
  return {
    hot: {
      send: () => {},
    },
    moduleGraph: {
      getModulesByFile: () => undefined,
      invalidateModule: () => {},
    },
    name,
  };
}

function createMockWatcher(): MockWatcher {
  const emitter = new EventEmitter() as MockWatcher;
  emitter.add = () => {};
  return emitter;
}

function createMockServer(watcher: MockWatcher): MockServer {
  const idToModuleMap = new Map<unknown, MockModule>();
  return {
    environments: {
      client: createMockEnvironment('client'),
      ssr: createMockEnvironment('ssr'),
    },
    moduleGraph: {
      getModuleById: (id: string) => idToModuleMap.get(id),
      getModulesByFile: (file: string) => {
        const matching = new Set<MockModule>();
        for (const mod of idToModuleMap.values()) {
          if (mod.file === file) {
            matching.add(mod);
          }
        }
        return matching.size === 0 ? undefined : matching;
      },
      idToModuleMap,
      invalidateAll: () => {},
      invalidateModule: () => {},
    },
    reloadModule: () => Promise.resolve(),
    restart: () => Promise.resolve(),
    watcher,
    ws: {
      send: () => {},
    },
  };
}

function invokeConfigureServer(plugin: YapyakPlugin, server: MockServer): void {
  const hook = findHook(plugin, 'configureServer');
  (hook as (server: unknown) => void).call(plugin, server);
}
