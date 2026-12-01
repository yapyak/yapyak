import type { SourceMap } from 'magic-string';
import type {
  ArrowFunctionExpression,
  ExpressionStatement,
  FunctionBody,
  Function as FunctionNode,
  Node,
} from 'oxc-parser';

import MagicString from 'magic-string';

import { collectChildren } from '../../child';
import { parseSourceFile } from '../../source-file';
import { findFreeIdentifier } from './identifier';

export type WrapComponentHooksRequest = {
  code: string;
  fileId: string;
  hookLocal: string;
  sourcePath?: string;
};

export type WrapComponentHooksResult = {
  code: string;
  map: SourceMap;
};

const GUARD_LOCAL = '_yapyak';

export function wrapComponentHooks(
  request: WrapComponentHooksRequest,
): WrapComponentHooksResult | undefined {
  const { code, fileId, hookLocal } = request;
  if (!code.includes(hookLocal)) {
    return undefined;
  }
  const sourceFile = parseSourceFile(fileId, {
    code,
    language: 'js',
    type: 'script',
  });
  if (sourceFile.fatalError !== undefined) {
    return undefined;
  }
  const targets = collectWrappedBodies(sourceFile.program, hookLocal);
  if (targets.length === 0) {
    return undefined;
  }
  const guardLocal = findFreeIdentifier(code, GUARD_LOCAL);
  const magicString = new MagicString(code);
  for (const { body, statement } of targets) {
    magicString.remove(statement.start, statement.end);
    magicString.appendLeft(
      body.start + 1,
      `const ${guardLocal}=${hookLocal}();try{`,
    );
    magicString.appendRight(body.end - 1, `}finally{${guardLocal}();}`);
  }
  return {
    code: magicString.toString(),
    map: magicString.generateMap({
      hires: true,
      source: request.sourcePath ?? fileId,
    }),
  };
}

type WrapTarget = {
  body: FunctionBody;
  statement: ExpressionStatement;
};

function collectWrappedBodies(root: Node, hookLocal: string): WrapTarget[] {
  const targets: WrapTarget[] = [];
  const visit = (node: Node): void => {
    const body = readSyncFunctionBody(node);
    if (body !== undefined) {
      const statement = findHookStatement(body, hookLocal);
      if (statement !== undefined) {
        targets.push({
          body,
          statement,
        });
      }
    }
    for (const child of collectChildren(node)) {
      visit(child);
    }
  };
  visit(root);
  return targets;
}

function readSyncFunctionBody(node: Node): FunctionBody | undefined {
  if (
    node.type === 'FunctionDeclaration' ||
    node.type === 'FunctionExpression'
  ) {
    const fn: FunctionNode = node;
    if (fn.async || fn.generator || fn.body === null) {
      return undefined;
    }
    return fn.body;
  }
  if (node.type === 'ArrowFunctionExpression') {
    const arrow: ArrowFunctionExpression = node;
    if (arrow.async || arrow.body.type !== 'BlockStatement') {
      return undefined;
    }
    return arrow.body;
  }
  return undefined;
}

function findHookStatement(
  body: FunctionBody,
  hookLocal: string,
): ExpressionStatement | undefined {
  for (const statement of body.body) {
    if (
      statement.type === 'ExpressionStatement' &&
      statement.expression.type === 'CallExpression' &&
      statement.expression.callee.type === 'Identifier' &&
      statement.expression.callee.name === hookLocal &&
      statement.expression.arguments.length === 0
    ) {
      return statement;
    }
  }
  return undefined;
}
