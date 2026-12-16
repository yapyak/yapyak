import type { Plugin, Rolldown } from 'vite';
import type { CompilerRuntime, Processor } from 'yapyak/processor';
import type { State } from './state';

import { isCandidateId } from './candidate-id';
import { escapeRegExp } from './reg-exp';
import { getNormalized } from './state';

export function createCompilerRuntimePlugin(state: State): Plugin {
  return {
    enforce: 'pre',
    name: 'yapyak:compiler-runtime',
    resolveId: {
      get filter():
        | {
            id: Rolldown.GeneralHookFilter<RegExp>;
          }
        | undefined {
        if (state.normalized === undefined) {
          return undefined;
        }
        const patterns = toSpecifierPatterns(state.normalized.processors);
        if (patterns.length === 0) {
          return undefined;
        }
        return {
          id: patterns,
        };
      },
      async handler(
        source: string,
        importer: string | undefined,
      ): Promise<string | null> {
        const compilerRuntime = findCompilerRuntime(
          getNormalized(state).processors,
          source,
        );
        if (
          compilerRuntime === undefined ||
          importer === undefined ||
          !isCandidateId(importer, state.filter, state.projectRoot)
        ) {
          return null;
        }
        const resolved = await this.resolve(compilerRuntime.module, importer, {
          skipSelf: true,
        });
        if (resolved === null || resolved.id === importer) {
          return null;
        }
        return resolved.id;
      },
    },
  };
}

function toSpecifierPatterns(processors: Processor[]): RegExp[] {
  const patterns: RegExp[] = [];
  for (const processor of processors) {
    const compilerRuntime = processor.runtime?.compilerRuntime;
    if (compilerRuntime === undefined) {
      continue;
    }
    for (const specifier of compilerRuntime.specifiers) {
      patterns.push(new RegExp(`^${escapeRegExp(specifier)}$`));
    }
  }
  return patterns;
}

function findCompilerRuntime(
  processors: Processor[],
  source: string,
): CompilerRuntime | undefined {
  for (const processor of processors) {
    const compilerRuntime = processor.runtime?.compilerRuntime;
    if (compilerRuntime?.specifiers.includes(source)) {
      return compilerRuntime;
    }
  }
  return undefined;
}
