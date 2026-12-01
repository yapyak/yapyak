import { describe, expect, it } from 'vitest';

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

function buildState(hookLocals: Record<string, string> = {}) {
  const state = createState({
    root: '/project',
  });
  for (const [fileId, local] of Object.entries(hookLocals)) {
    state.componentHookLocals.set(fileId, local);
  }
  return state;
}

describe('createComponentHookPlugin', () => {
  it('returns a plugin that runs after other plugins', () => {
    const plugin = createComponentHookPlugin(buildState());

    expect(plugin.enforce).toBe('post');
    expect((plugin.transform as TransformHook).order).toBe('post');
  });

  it('rewrites injected component hooks with a `try`/`finally` guard', () => {
    const plugin = createComponentHookPlugin(
      buildState({
        'src/a.tsx': 'useYapyak',
      }),
    );
    const code = 'export function Header() { useYapyak(); return "Hello"; }';

    const result = (plugin.transform as TransformHook).handler(
      code,
      '/project/src/a.tsx',
    );

    expect(result?.code).toBe(
      'export function Header() {const _yapyak=useYapyak();try{  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('returns null for virtual modules', () => {
    const plugin = createComponentHookPlugin(
      buildState({
        'src/a.tsx': 'useYapyak',
      }),
    );

    const result = (plugin.transform as TransformHook).handler(
      'export function Header() { useYapyak(); return "Hello"; }',
      '\0virtual:module',
    );

    expect(result).toBeNull();
  });

  it('returns null when no component hook was recorded for the file', () => {
    const plugin = createComponentHookPlugin(buildState());

    const result = (plugin.transform as TransformHook).handler(
      'export function Header() { useYapyak(); return "Hello"; }',
      '/project/src/a.tsx',
    );

    expect(result).toBeNull();
  });

  it('returns null when no component hook call is present in the output', () => {
    const plugin = createComponentHookPlugin(
      buildState({
        'src/a.tsx': 'useYapyak',
      }),
    );

    const result = (plugin.transform as TransformHook).handler(
      'export function Header() { return "Hello"; }',
      '/project/src/a.tsx',
    );

    expect(result).toBeNull();
  });
});
