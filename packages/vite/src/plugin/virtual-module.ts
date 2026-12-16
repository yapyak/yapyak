import type { Plugin } from 'vite';
import type { State } from './state';

import { defineRuntime } from 'yapyak/config/internal';

import { RUNTIME_ID, RUNTIME_RESOLVED } from '../virtual-runtime';
import { escapeRegExp } from './reg-exp';
import { getNormalized, getResolver } from './state';

export function createVirtualModulePlugin(state: State): Plugin {
  return {
    enforce: 'pre',
    load: {
      filter: {
        id: RUNTIME_RESOLVED_RX,
      },
      handler(id: string): string | null {
        if (id === RUNTIME_RESOLVED) {
          const normalized = getNormalized(state);
          const emitted = getResolver(state).getEmittedLocales();
          return defineRuntime({
            adoptDocumentLocale: normalized.adoptDocumentLocale,
            defaultLocale: emitted.defaultLocale,
            detectUserLocale: normalized.detectUserLocale,
            locales: emitted.locales,
            persistence: normalized.persistence,
            syncHtmlAttributes: normalized.syncHtmlAttributes,
          });
        }
        return null;
      },
    },
    name: 'yapyak:virtual-module',
    resolveId: {
      filter: {
        id: RUNTIME_ID_RX,
      },
      handler(id: string): string | null {
        if (id === RUNTIME_ID) {
          return RUNTIME_RESOLVED;
        }
        return null;
      },
    },
  };
}

const RUNTIME_ID_RX = new RegExp(`^${escapeRegExp(RUNTIME_ID)}$`);

const RUNTIME_RESOLVED_RX = new RegExp(`^${escapeRegExp(RUNTIME_RESOLVED)}$`);
