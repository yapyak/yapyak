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
      async handler(
        code: string,
        id: string,
      ): Promise<{
        code: string;
        map: WrapComponentHooksResult['map'];
      } | null> {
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
        if (!code.includes(runtime.componentHook.invoke)) {
          return null;
        }
        const resolved = await this.resolve(runtime.module, filePath, {
          skipSelf: true,
        });
        const result = wrapComponentHooks({
          code,
          fileId,
          hookInvoke: runtime.componentHook.invoke,
          resolvedRuntimeModule: resolved?.id,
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
