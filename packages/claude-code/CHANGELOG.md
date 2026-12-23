# @yapyak/claude-code

## 0.0.20

### Patch Changes

- Updated dependencies []:
  - yapyak@0.0.20

## 0.0.19

### Patch Changes

- [`a138857`](https://github.com/yapyak/yapyak/commit/a1388573bf89b8e00bf3a477ff6089d8c8f03174) Thanks [@qwuide](https://github.com/qwuide)! - Throw a `TranslatorAuthError` that names the cause when the `claude` CLI reports "Credit balance is too low". The failure surfaced as "`claude` reported an error (success). Credit balance is too low", which said neither that the CLI bills an API account nor how to fix it. The message now says that the CLI bills an API account and how to move it back to the Claude subscription, and a reported error no longer prints the CLI's `success` subtype.

- [`7bd7677`](https://github.com/yapyak/yapyak/commit/7bd76776564fa6af1159649ccb001790e803de4a) Thanks [@qwuide](https://github.com/qwuide)! - Require Node.js 22.23.4 or later. The October 2026 Node.js security releases shipped in 22.23.4 and 24.22.1, and Astro 7.4.2 declares `"node": ">=22.23.4"`, so `@yapyak/astro` already needs that version to build. Every package now declares the same `engines` range. See `BREAKING.md` for the upgrade steps.
- Updated dependencies [[`8023024`](https://github.com/yapyak/yapyak/commit/80230246f113266b7a8c1df0b123979106f0c3cf), [`08df832`](https://github.com/yapyak/yapyak/commit/08df832c2bb65b13c33f9f90d2cba4fd96c76d46), [`2064ea8`](https://github.com/yapyak/yapyak/commit/2064ea8071c4d3843ad0e0b6af139a89b40df8a6), [`b2fcd63`](https://github.com/yapyak/yapyak/commit/b2fcd636300845dd0a7edd680569275931ec0a66), [`046c0c7`](https://github.com/yapyak/yapyak/commit/046c0c72e15953428ec1442e06682ece1b872bbc), [`7bd7677`](https://github.com/yapyak/yapyak/commit/7bd76776564fa6af1159649ccb001790e803de4a), [`376aa0b`](https://github.com/yapyak/yapyak/commit/376aa0b493b82f78b3a48cebdd2fe62dc953c016)]:
  - yapyak@0.0.19

## 0.0.18

### Patch Changes

- Updated dependencies []:
  - yapyak@0.0.18

## 0.0.17

### Patch Changes

- Updated dependencies [[`77b74e1`](https://github.com/yapyak/yapyak/commit/77b74e1f88e5df7c7a28d729d00a9c14078f6c94)]:
  - yapyak@0.0.17

## 0.0.16

### Patch Changes

- Updated dependencies [[`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`2c90812`](https://github.com/yapyak/yapyak/commit/2c9081231c15529f283fb09b6c7249cd1f1c65ea), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`d41cccc`](https://github.com/yapyak/yapyak/commit/d41cccca576e305ea407feaf33ee8445b880cc93), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a)]:
  - yapyak@0.0.16

## 0.0.15

### Patch Changes

- Updated dependencies [[`4ce29e8`](https://github.com/yapyak/yapyak/commit/4ce29e87a770fad18e42b12aea7ec09a60b0d23b), [`83282fa`](https://github.com/yapyak/yapyak/commit/83282faceeb54699b47897bf3745e1e30c102351), [`8dbe2cf`](https://github.com/yapyak/yapyak/commit/8dbe2cf8bcb864acc2b22a9415e12d5ba3b424a2), [`216aa29`](https://github.com/yapyak/yapyak/commit/216aa29eccef60f3e4f5afd9af3f4fc92d378b01)]:
  - yapyak@0.0.15

## 0.0.14

### Patch Changes

- [#21](https://github.com/yapyak/yapyak/pull/21) [`1cae504`](https://github.com/yapyak/yapyak/commit/1cae5041d17fdbc7382bd8d1e2c6385edc3555ee) Thanks [@qwuide](https://github.com/qwuide)! - Add the Claude Code translator. `claudeCode()` spawns the local `claude` CLI in print mode, so auto-translation runs on the developer's Claude subscription with no API key. The compiler's call-site context, voice, glossary, and style examples flow through the same shared prompt as the API translators, and the CLI runs outside the project directory, so the prompt stays the compiler's alone.

- Updated dependencies [[`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a), [`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a)]:
  - yapyak@0.0.14
