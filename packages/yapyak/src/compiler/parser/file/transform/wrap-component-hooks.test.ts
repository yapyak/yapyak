import { describe, expect, it } from 'vitest';

import { wrapComponentHooks } from './wrap-component-hooks';

describe('wrapComponentHooks', () => {
  it('rewrites a component body with a `try`/`finally` guard', () => {
    const code = 'export function Header() {useYapyak(); return "Hello"; }';

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookLocal: 'useYapyak',
    });

    expect(result?.code).toBe(
      'export function Header() {const _yapyak=useYapyak();try{ return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('rewrites a React Compiler output where memo cache precedes the hook', () => {
    const code =
      'export function Header() { const $ = _c(1); useYapyak(); return "Hello"; }';

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookLocal: 'useYapyak',
    });

    expect(result?.code).toBe(
      'export function Header() {const _yapyak=useYapyak();try{ const $ = _c(1);  return "Hello"; }finally{_yapyak();}}',
    );
  });

  it('rewrites aliased hook locals and avoids guard identifier collisions', () => {
    const code = [
      'const _yapyak = 1;',
      'const Row = () => { useYapyak_$0(); return _yapyak; };',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookLocal: 'useYapyak_$0',
    });

    expect(result?.code).toContain(
      'const Row = () => {const _yapyak_$0=useYapyak_$0();try{  return _yapyak; }finally{_yapyak_$0();}};',
    );
  });

  it('returns undefined when the hook local is absent', () => {
    const result = wrapComponentHooks({
      code: 'export function Header() { return "Hello"; }',
      fileId: 'src/a.tsx',
      hookLocal: 'useYapyak',
    });

    expect(result).toBeUndefined();
  });

  it('skips async and generator functions', () => {
    const code = [
      'async function Load() { useYapyak(); return "Hello"; }',
      'function* Stream() { useYapyak(); yield "Hello"; }',
    ].join('\n');

    const result = wrapComponentHooks({
      code,
      fileId: 'src/a.tsx',
      hookLocal: 'useYapyak',
    });

    expect(result).toBeUndefined();
  });

  it('returns undefined when parsing fails', () => {
    const result = wrapComponentHooks({
      code: 'function ( useYapyak()',
      fileId: 'src/a.tsx',
      hookLocal: 'useYapyak',
    });

    expect(result).toBeUndefined();
  });
});
