import { describe, expect, it } from 'vitest';

import { wrapComponentHooks } from './wrap-component-hooks';

const RUNTIME_MODULE = '@yapyak/react/internal';
const HOOK_INVOKE = 'useYapyak';

describe('wrapComponentHooks', () => {
  it('rewrites a component body with a `try`/`finally` guard', () => {
    const code = [
      `import { useYapyak } from '${RUNTIME_MODULE}';`,
      'export function Header() {useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result?.code).toContain(
      'export function Header() {const _yapyak=useYapyak();try{ return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('rewrites a React Compiler output where memo cache precedes the hook', () => {
    const code = [
      'import { c as _c } from "react/compiler-runtime";',
      `import { useYapyak } from '${RUNTIME_MODULE}';`,
      'export function Header() { const $ = _c(1); useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result?.code).toContain(
      'export function Header() {const _yapyak=useYapyak();try{ const $ = _c(1);  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('rewrites aliased hook imports and avoids local identifier collisions', () => {
    const code = [
      `import { useYapyak as useYapyak_1 } from '${RUNTIME_MODULE}';`,
      'const _yapyak = 1;',
      'const Row = () => { useYapyak_1(); return _yapyak; };',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result?.code).toContain(
      'const Row = () => {const _yapyak_$0=useYapyak_1();try{  return _yapyak; }finally{_yapyak_$0();}};',
    );
  });

  it('rewrites a component when Vite rewrites the runtime import to a resolved path', () => {
    const code = [
      "import { useYapyak } from '/@fs/workspace/packages/react/dist/internal.js?v=1';",
      'export function Header() { useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      resolvedRuntimeModule: '/workspace/packages/react/dist/internal.js',
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result?.code).toContain(
      'export function Header() {const _yapyak=useYapyak();try{  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('returns undefined when the runtime module is absent', () => {
    const result = wrapComponentHooks({
      code: 'export function Header() { return "Hello"; }',
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result).toBeUndefined();
  });

  it('returns undefined when the hook is not imported from the runtime module', () => {
    const code = [
      `import '${RUNTIME_MODULE}';`,
      'export function Header() { useYapyak(); return "Hello"; }',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result).toBeUndefined();
  });

  it('skips async and generator functions', () => {
    const code = [
      `import { useYapyak } from '${RUNTIME_MODULE}';`,
      'async function Load() { useYapyak(); return "Hello"; }',
      'function* Stream() { useYapyak(); yield "Hello"; }',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result).toBeUndefined();
  });

  it('returns undefined when parsing fails', () => {
    const result = wrapComponentHooks({
      code: `import { useYapyak } from '${RUNTIME_MODULE}'; function (`,
      fileId: 'src/a.tsx',
      hookInvoke: HOOK_INVOKE,
      runtimeModule: RUNTIME_MODULE,
    });

    expect(result).toBeUndefined();
  });
});
