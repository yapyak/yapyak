import { describe, expect, it } from 'vitest';
import { normalizeYapyakConfig } from 'yapyak/config/internal';
import { createProcessor } from 'yapyak/processor';

import { createComponentHookPlugin } from './component-hook';
import { createState } from './state';

type TransformHook = {
  handler: (
    code: string,
    id: string,
  ) => {
    code: string;
    map: unknown;
  } | null;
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

describe('createComponentHookPlugin', () => {
  it('returns a plugin that runs after other plugins', () => {
    const plugin = createComponentHookPlugin(buildState());

    expect(plugin.enforce).toBe('post');
    expect((plugin.transform as TransformHook).order).toBe('post');
  });

  it('rewrites injected component hooks with a `try`/`finally` guard', () => {
    const plugin = createComponentHookPlugin(buildState());
    const code = [
      "import { useYapyak } from '@yapyak/react/internal';",
      'export function Header() { useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = (plugin.transform as TransformHook).handler(
      code,
      '/project/src/a.tsx',
    );

    expect(result?.code).toContain(
      'export function Header() {const _yapyak=useYapyak();try{  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('returns null for virtual modules', () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = (plugin.transform as TransformHook).handler(
      "import { useYapyak } from '@yapyak/react/internal';",
      '\0virtual:module',
    );

    expect(result).toBeNull();
  });

  it('returns null when the file is excluded by the filter', () => {
    const plugin = createComponentHookPlugin(buildState(() => false));

    const result = (plugin.transform as TransformHook).handler(
      "import { useYapyak } from '@yapyak/react/internal';",
      '/project/src/a.tsx',
    );

    expect(result).toBeNull();
  });

  it('returns null when the processor has no component hook', () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = (plugin.transform as TransformHook).handler(
      "import { useYapyak } from '@yapyak/react/internal';",
      '/project/src/a.ts',
    );

    expect(result).toBeNull();
  });

  it('returns null when no component hook call is present', () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = (plugin.transform as TransformHook).handler(
      'export function Header() { return "Hello"; }',
      '/project/src/a.tsx',
    );

    expect(result).toBeNull();
  });
});
