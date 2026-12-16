import type { LocaleResolver } from '../locale-resolver';

import { describe, expect, it } from 'vitest';
import { normalizeYapyakConfig } from 'yapyak/config/internal';

import { RUNTIME_ID, RUNTIME_RESOLVED } from '../virtual-runtime';
import { createState } from './state';
import { createVirtualModulePlugin } from './virtual-module';

function buildResolver(): LocaleResolver {
  return {
    getDiscovery: () => ({
      defaultLocale: 'en',
      locales: [
        'en',
        'sv',
      ],
      sourceLocale: 'en',
      warnings: [],
    }),
    getEmittedLocales: () => ({
      defaultLocale: 'en',
      locales: [
        'en',
        'sv',
      ],
    }),
    getLocaleData: () => ({}),
    getProjectLocales: () => ({
      defaultLocale: 'en',
      locales: [
        'en',
        'sv',
      ],
      sourceLocale: 'en',
    }),
    invalidateData: () => {},
    invalidateStructure: () => {},
  };
}

type VirtualModuleHook = {
  filter: {
    id: RegExp;
  };
  handler: (id: string) => string | null;
};

describe('createVirtualModulePlugin', () => {
  describe('load', () => {
    it('holds a filter that matches only the resolved virtual id', () => {
      const plugin = createVirtualModulePlugin(createState());
      const { id } = (plugin.load as VirtualModuleHook).filter;

      expect(id.test(RUNTIME_RESOLVED)).toBe(true);
      expect(id.test(`${RUNTIME_RESOLVED}x`)).toBe(false);
      expect(id.test(RUNTIME_ID)).toBe(false);
    });

    it('returns the defined runtime source for the resolved virtual id', () => {
      const state = createState();
      state.normalized = normalizeYapyakConfig({});
      state.resolver = buildResolver();
      const plugin = createVirtualModulePlugin(state);
      const result = (plugin.load as VirtualModuleHook).handler(
        RUNTIME_RESOLVED,
      );
      expect(result).toBeTypeOf('string');
      expect(result).toContain('export');
    });

    it('returns `null` for every other id', () => {
      const state = createState();
      state.normalized = normalizeYapyakConfig({});
      state.resolver = buildResolver();
      const plugin = createVirtualModulePlugin(state);
      const result = (plugin.load as VirtualModuleHook).handler(
        'some-other-id',
      );
      expect(result).toBeNull();
    });
  });

  describe('resolveId', () => {
    it('holds a filter that matches only the runtime id', () => {
      const plugin = createVirtualModulePlugin(createState());
      const { id } = (plugin.resolveId as VirtualModuleHook).filter;

      expect(id.test(RUNTIME_ID)).toBe(true);
      expect(id.test(`${RUNTIME_ID}/x`)).toBe(false);
      expect(id.test(RUNTIME_RESOLVED)).toBe(false);
    });

    it('resolves the runtime id to the resolved virtual id', () => {
      const state = createState();
      state.normalized = normalizeYapyakConfig({});
      state.resolver = buildResolver();
      const plugin = createVirtualModulePlugin(state);
      const result = (plugin.resolveId as VirtualModuleHook).handler(
        RUNTIME_ID,
      );
      expect(result).toBe(RUNTIME_RESOLVED);
    });

    it('returns `null` for every other id', () => {
      const state = createState();
      state.normalized = normalizeYapyakConfig({});
      state.resolver = buildResolver();
      const plugin = createVirtualModulePlugin(state);
      const result = (plugin.resolveId as VirtualModuleHook).handler(
        'some-other-id',
      );
      expect(result).toBeNull();
    });
  });
});
