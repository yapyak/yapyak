# @yapyak/nuxt

## 0.0.20

### Patch Changes

- Updated dependencies [[`9e07590`](https://github.com/yapyak/yapyak/commit/9e075909efdd4f51db257c76e8097b2b0b9e490c)]:
  - @yapyak/vite@0.0.20
  - @yapyak/vue@0.0.20
  - yapyak@0.0.20

## 0.0.19

### Patch Changes

- [#43](https://github.com/yapyak/yapyak/pull/43) [`8023024`](https://github.com/yapyak/yapyak/commit/80230246f113266b7a8c1df0b123979106f0c3cf) Thanks [@spencemc](https://github.com/spencemc)! - Add `adoptDocumentLocale` config option so SSR apps can adopt the server-rendered `<html lang>` during browser initialization (after persistence and before `detectUserLocale`) to prevent hydration mismatches without affecting static SPAs.

- [`7bd7677`](https://github.com/yapyak/yapyak/commit/7bd76776564fa6af1159649ccb001790e803de4a) Thanks [@qwuide](https://github.com/qwuide)! - Require Node.js 22.23.4 or later. The October 2026 Node.js security releases shipped in 22.23.4 and 24.22.1, and Astro 7.4.2 declares `"node": ">=22.23.4"`, so `@yapyak/astro` already needs that version to build. Every package now declares the same `engines` range. See `BREAKING.md` for the upgrade steps.
- Updated dependencies [[`8023024`](https://github.com/yapyak/yapyak/commit/80230246f113266b7a8c1df0b123979106f0c3cf), [`08df832`](https://github.com/yapyak/yapyak/commit/08df832c2bb65b13c33f9f90d2cba4fd96c76d46), [`2064ea8`](https://github.com/yapyak/yapyak/commit/2064ea8071c4d3843ad0e0b6af139a89b40df8a6), [`b2fcd63`](https://github.com/yapyak/yapyak/commit/b2fcd636300845dd0a7edd680569275931ec0a66), [`046c0c7`](https://github.com/yapyak/yapyak/commit/046c0c72e15953428ec1442e06682ece1b872bbc), [`7bd7677`](https://github.com/yapyak/yapyak/commit/7bd76776564fa6af1159649ccb001790e803de4a), [`376aa0b`](https://github.com/yapyak/yapyak/commit/376aa0b493b82f78b3a48cebdd2fe62dc953c016)]:
  - @yapyak/vite@0.0.19
  - yapyak@0.0.19
  - @yapyak/vue@0.0.19

## 0.0.18

### Patch Changes

- Updated dependencies [[`54c7a3b`](https://github.com/yapyak/yapyak/commit/54c7a3b99566f5358e1918946539499758206f2f)]:
  - @yapyak/vite@0.0.18
  - @yapyak/vue@0.0.18
  - yapyak@0.0.18

## 0.0.17

### Patch Changes

- Updated dependencies [[`77b74e1`](https://github.com/yapyak/yapyak/commit/77b74e1f88e5df7c7a28d729d00a9c14078f6c94)]:
  - yapyak@0.0.17
  - @yapyak/vite@0.0.17
  - @yapyak/vue@0.0.17

## 0.0.16

### Patch Changes

- Updated dependencies [[`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`2c90812`](https://github.com/yapyak/yapyak/commit/2c9081231c15529f283fb09b6c7249cd1f1c65ea), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`d41cccc`](https://github.com/yapyak/yapyak/commit/d41cccca576e305ea407feaf33ee8445b880cc93), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a)]:
  - @yapyak/vue@0.0.16
  - @yapyak/vite@0.0.16
  - yapyak@0.0.16

## 0.0.15

### Patch Changes

- [`83282fa`](https://github.com/yapyak/yapyak/commit/83282faceeb54699b47897bf3745e1e30c102351) Thanks [@qwuide](https://github.com/qwuide)! - Separate the source locale from the default locale. `defaultLocale` named both the language of the `t()` source strings and the locale a visitor gets when nothing else decides, so a project written in English for Swedish users had no way to start in Swedish without also treating Swedish as the source. The new `sourceLocale` option holds the source language and defaults to `defaultLocale`, so existing configs behave as before. `defaultLocale` is now only the locale that applies when no persisted or detected locale matches, and `yapyak status` marks the source locale as `(source)`.
- Updated dependencies [[`4ce29e8`](https://github.com/yapyak/yapyak/commit/4ce29e87a770fad18e42b12aea7ec09a60b0d23b), [`83282fa`](https://github.com/yapyak/yapyak/commit/83282faceeb54699b47897bf3745e1e30c102351), [`8dbe2cf`](https://github.com/yapyak/yapyak/commit/8dbe2cf8bcb864acc2b22a9415e12d5ba3b424a2), [`216aa29`](https://github.com/yapyak/yapyak/commit/216aa29eccef60f3e4f5afd9af3f4fc92d378b01), [`3481723`](https://github.com/yapyak/yapyak/commit/34817232251735ba0f6e4927a1aca8c74484160c)]:
  - yapyak@0.0.15
  - @yapyak/vite@0.0.15
  - @yapyak/vue@0.0.15

## 0.0.14

### Patch Changes

- Updated dependencies [[`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a), [`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a), [`5a0dede`](https://github.com/yapyak/yapyak/commit/5a0dede515c2f568b9e5ef84707922bbeb981b1e), [`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a)]:
  - yapyak@0.0.14
  - @yapyak/vue@0.0.14
  - @yapyak/vite@0.0.14

## 0.0.13

### Patch Changes

- [#18](https://github.com/yapyak/yapyak/pull/18) [`57d75df`](https://github.com/yapyak/yapyak/commit/57d75dfc5c49268a86d9ee279189aa1ad147d34b) Thanks [@qwuide](https://github.com/qwuide)! - Add `@yapyak/nuxt`, installed as the single yapyak package: `yapyak` ships inside it, and a forwarded `yapyak` bin keeps the CLI available. `nuxi module add @yapyak/nuxt` registers the module and writes a starter `yapyak.config.ts` at the project root. The module wires the compiler into Vite, registers `RichText`, auto-imports `t`, scopes locale state per request on the server, and syncs `<html lang>` and `dir`. An unbound `t()` binds to yapyak through the new `nuxt()` processor, so components need no import, and the CLI and the editor extension read the same binding from the config.

- Updated dependencies []:
  - yapyak@0.0.13
  - @yapyak/vite@0.0.13
  - @yapyak/vue@0.0.13
