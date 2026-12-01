import type { Plugin } from 'vite';
import type { WrapComponentHooksResult } from 'yapyak/compiler/internal';
import type { State } from './state';

import { wrapComponentHooks } from 'yapyak/compiler/internal';

import { toFileId } from './file-id';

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
        const fileId = toFileId(state.projectRoot, filePath);
        const hookLocal = state.componentHookLocals.get(fileId);
        if (hookLocal === undefined) {
          return null;
        }
        const result = wrapComponentHooks({
          code,
          fileId,
          hookLocal,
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
