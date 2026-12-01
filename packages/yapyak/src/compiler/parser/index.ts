export type { Diagnostic } from './diagnostic';
export type {
  ExtractFileResult,
  ExtractedMessage,
  Location,
} from './file/extract';
export type { TransformFileResult } from './file/transform';
export type { WrapComponentHooksResult } from './file/transform/wrap-component-hooks';

export { extractFile, hasParseFailure } from './file/extract';
export { transformFile } from './file/transform';
export { wrapComponentHooks } from './file/transform/wrap-component-hooks';
export { resolveProcessor } from './processor';
