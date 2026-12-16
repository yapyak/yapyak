import type { Plugin, Rolldown } from 'vite';
import type {
  ExtractFileResult,
  LocaleData,
  TransformFileResult,
} from 'yapyak/compiler/internal';
import type { FilterPattern } from 'yapyak/config';
import type { State } from './state';

import { normalizePath } from 'vite';
import {
  findTranslation,
  getDocsUrl,
  resolveProcessor,
  transformFile,
} from 'yapyak/compiler/internal';

import { isCandidateId } from './candidate-id';
import { formatDiagnostic, renderErrorDiagnostics } from './error-diagnostic';
import { resolveExtraction } from './extraction';
import { toFileId } from './file-id';
import { isLocaleFile } from './locale-file';
import { escapeRegExp } from './reg-exp';
import { getNormalized, getResolver } from './state';
import { join } from 'node:path';

export function createTransformPlugin(state: State): Plugin {
  return {
    enforce: 'pre',
    name: 'yapyak:transform',
    transform: {
      get filter(): Rolldown.HookFilter | undefined {
        if (state.normalized === undefined) {
          return undefined;
        }
        return toTransformHookFilter(
          state.projectRoot,
          state.normalized.include,
        );
      },
      handler(code: string, id: string): TransformHookResult {
        if (id.startsWith('\0')) {
          return null;
        }
        if (VITE_NON_CODE_QUERY_RX.test(id)) {
          return null;
        }
        const queryStart = id.indexOf('?');
        const filePath = queryStart === -1 ? id : id.slice(0, queryStart);
        if (!isCandidateId(filePath, state.filter, state.projectRoot)) {
          return null;
        }
        if (state.command === 'serve') {
          return transformCandidate(this, state, code, filePath);
        }
        const cached = state.transformCache.get(id);
        if (cached?.source === code) {
          if (cached.result === null) {
            return null;
          }
          addLocaleWatchFiles(this, state);
          return cached.result;
        }
        const result = transformCandidate(this, state, code, filePath);
        state.transformCache.set(id, {
          result,
          source: code,
        });
        return result;
      },
      order: 'pre',
    },
    watchChange(
      id: string,
      change: {
        event: 'create' | 'delete' | 'update';
      },
    ): void {
      if (state.command !== 'build') {
        return;
      }
      if (!isLocaleFile(state, id)) {
        return;
      }
      state.transformCache.clear();
      if (change.event === 'update') {
        getResolver(state).invalidateData();
        return;
      }
      getResolver(state).invalidateStructure();
    },
  };
}

type TransformHookResult = {
  code: string;
  map: TransformFileResult['map'] | null;
} | null;

function toTransformHookFilter(
  projectRoot: string,
  include: FilterPattern,
): Rolldown.HookFilter {
  const exclude = [
    /^\0/,
    VITE_NON_CODE_QUERY_RX,
  ];
  const patterns = Array.isArray(include)
    ? include
    : [
        include,
      ];
  const canLeaveProjectRoot = patterns.some(
    (pattern) => pattern instanceof RegExp || pattern.includes('..'),
  );
  if (canLeaveProjectRoot) {
    return {
      id: {
        exclude,
      },
    };
  }
  return {
    id: {
      exclude,
      include: new RegExp(`^${escapeRegExp(normalizePath(projectRoot))}/`),
    },
  };
}

function transformCandidate(
  context: Rolldown.TransformPluginContext,
  state: State,
  code: string,
  filePath: string,
): TransformHookResult {
  const fileId = toFileId(state.projectRoot, filePath);
  const { locales } = getResolver(state).getEmittedLocales();
  const extracted = resolveExtraction(state, fileId, code);
  const errorDiagnostics = renderErrorDiagnostics(state.logger, extracted);
  const firstError = errorDiagnostics[0];
  if (firstError !== undefined) {
    for (let index = 1; index < errorDiagnostics.length; index += 1) {
      const subsequent = errorDiagnostics[index];
      if (subsequent !== undefined) {
        state.logger.error(formatDiagnostic(subsequent));
      }
    }
    context.error({
      code: firstError.code,
      id: firstError.fileId,
      loc: {
        column: firstError.range.start.column,
        file: firstError.fileId,
        line: firstError.range.start.line,
      },
      message: `${firstError.message}\nSee ${getDocsUrl(firstError.code)}`,
    });
  }
  if (
    extracted.callSites.length === 0 &&
    resolveProcessor(fileId, code, getNormalized(state).processors).runtime
      ?.componentHook === undefined
  ) {
    return null;
  }
  const translations = buildTranslations({
    extracted,
    fileId,
    localeData: getResolver(state).getLocaleData(),
    locales,
  });
  let localeFilePaths: Record<string, string> | undefined;
  if (
    state.command === 'serve' &&
    context.environment.config.consumer === 'server'
  ) {
    const localesDir = join(state.projectRoot, getNormalized(state).localesDir);
    localeFilePaths = {};
    for (const locale of locales) {
      localeFilePaths[locale] = join(localesDir, `${locale}.json`);
    }
  }
  const result = transformFile({
    dev: state.command === 'serve',
    extracted,
    fileId,
    localeFilePaths,
    locales,
    processors: getNormalized(state).processors,
    source: code,
    sourceLocale: getResolver(state).getProjectLocales().sourceLocale,
    sourcePath: filePath,
    translations,
  });
  if (result.code === code) {
    return null;
  }
  if (state.command === 'build') {
    addLocaleWatchFiles(context, state);
  }
  return {
    code: result.code,
    map: result.map,
  };
}

function addLocaleWatchFiles(
  context: Rolldown.TransformPluginContext,
  state: State,
): void {
  const localesDir = join(state.projectRoot, getNormalized(state).localesDir);
  for (const locale of getResolver(state).getProjectLocales().locales) {
    context.addWatchFile(join(localesDir, `${locale}.json`));
  }
}

const VITE_NON_CODE_QUERY_RX =
  /\?(?:raw|url|inline|worker|sharedworker|init)\b/;

type BuildTranslationsInput = {
  extracted: ExtractFileResult;
  fileId: string;
  localeData: LocaleData;
  locales: string[];
};

function buildTranslations(
  input: BuildTranslationsInput,
): Record<string, Record<string, string>> {
  const translations: Record<string, Record<string, string>> = {};
  for (const message of input.extracted.messages) {
    for (const locale of input.locales) {
      const value = findTranslation(
        input.localeData[locale]?.[input.fileId]?.[message.source],
        message.context,
      );
      if (value === undefined || value === '') {
        continue;
      }
      let localeMap = translations[locale];
      if (!localeMap) {
        localeMap = {};
        translations[locale] = localeMap;
      }
      localeMap[message.id] = value;
    }
  }
  return translations;
}
