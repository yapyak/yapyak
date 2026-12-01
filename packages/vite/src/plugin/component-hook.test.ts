import { describe, expect, it, vi } from 'vitest';
import { normalizeYapyakConfig } from 'yapyak/config/internal';
import { createProcessor } from 'yapyak/processor';

import { createComponentHookPlugin } from './component-hook';
import { createState } from './state';

type TransformContext = {
  resolve: (
    source: string,
    importer: string | undefined,
    options: {
      skipSelf: boolean;
    },
  ) => Promise<{
    id: string;
  } | null>;
};

type TransformHook = {
  handler: (
    this: TransformContext,
    code: string,
    id: string,
  ) => Promise<{
    code: string;
    map: unknown;
  } | null>;
  order: 'post';
};

function buildState(filter: (fileId: string) => boolean = () => true) {
  const state = createState({
    root: '/project',
  });
  state.filter = filter;
  state.normalized = normalizeYapyakConfig({
    processors: [
      createProcessor({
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
      }),
    ],
  });
  return state;
}

function buildContext(resolvedId: string | null = null): TransformContext {
  return {
    resolve: vi.fn(async () =>
      resolvedId === null
        ? null
        : {
            id: resolvedId,
          },
    ),
  };
}

describe('createComponentHookPlugin', () => {
  it('returns a plugin that runs after other plugins', () => {
    const plugin = createComponentHookPlugin(buildState());

    expect(plugin.enforce).toBe('post');
    expect((plugin.transform as TransformHook).order).toBe('post');
  });

  it('rewrites injected component hooks with a `try`/`finally` guard', async () => {
    const plugin = createComponentHookPlugin(buildState());
    const code = [
      "import { useYapyak } from '@yapyak/react/internal';",
      'export function Header() { useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = await (plugin.transform as TransformHook).handler.call(
      buildContext(),
      code,
      '/project/src/a.tsx',
    );

    expect(result?.code).toContain(
      'export function Header() {const _yapyak=useYapyak();try{  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('rewrites injected component hooks when Vite rewrites the runtime specifier', async () => {
    const plugin = createComponentHookPlugin(buildState());
    const code = [
      "import { useYapyak } from '/@fs/workspace/packages/react/dist/internal.js';",
      'export function Header() { useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = await (plugin.transform as TransformHook).handler.call(
      buildContext('/workspace/packages/react/dist/internal.js'),
      code,
      '/project/src/a.tsx',
    );

    expect(result?.code).toContain(
      'export function Header() {const _yapyak=useYapyak();try{  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('returns null for virtual modules', async () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = await (plugin.transform as TransformHook).handler.call(
      buildContext(),
      "import { useYapyak } from '@yapyak/react/internal';",
      '\0virtual:module',
    );

    expect(result).toBeNull();
  });

  it('returns null when the file is excluded by the filter', async () => {
    const plugin = createComponentHookPlugin(buildState(() => false));

    const result = await (plugin.transform as TransformHook).handler.call(
      buildContext(),
      "import { useYapyak } from '@yapyak/react/internal';",
      '/project/src/a.tsx',
    );

    expect(result).toBeNull();
  });

  it('returns null when the processor has no component hook', async () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = await (plugin.transform as TransformHook).handler.call(
      buildContext(),
      "import { useYapyak } from '@yapyak/react/internal';",
      '/project/src/a.ts',
    );

    expect(result).toBeNull();
  });

  it('returns null when no component hook call is present', async () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = await (plugin.transform as TransformHook).handler.call(
      buildContext(),
      'export function Header() { return "Hello"; }',
      '/project/src/a.tsx',
    );

    expect(result).toBeNull();
  });
});
