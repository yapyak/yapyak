import type { Plugin } from 'vite';
import type { WrapComponentHooksResult } from 'yapyak/compiler/internal';
import type { State } from './state';

import { resolveProcessor, wrapComponentHooks } from 'yapyak/compiler/internal';

import { isCandidateId } from './candidate-id';
import { toFileId } from './file-id';
import { getNormalized } from './state';

export function createComponentHookPlugin(state: State): Plugin {
  return {
    enforce: 'post',
    name: 'yapyak:component-hook',
    transform: {
      handler(
        code: string,
        id: string,
      ): {
        code: string;
        map: WrapComponentHooksResult['map'];
      } | null {
        if (id.startsWith('\0')) {
          return null;
        }
        const queryStart = id.indexOf('?');
        const filePath = queryStart === -1 ? id : id.slice(0, queryStart);
        if (!isCandidateId(filePath, state.filter, state.projectRoot)) {
          return null;
        }
        const fileId = toFileId(state.projectRoot, filePath);
        const runtime = resolveProcessor(
          fileId,
          code,
          getNormalized(state).processors,
        ).runtime;
        if (runtime?.componentHook === undefined) {
          return null;
        }
        const result = wrapComponentHooks({
          code,
          fileId,
          hookInvoke: runtime.componentHook.invoke,
          runtimeModule: runtime.module,
          sourcePath: filePath,
        });
        if (result === undefined) {
          return null;
        }
        return {
          code: result.code,
          map: result.map,
        };
      },
      order: 'post',
    },
  };
}
