# @yapyak/vite

## 0.0.20

### Patch Changes

- [#47](https://github.com/yapyak/yapyak/pull/47) [`9e07590`](https://github.com/yapyak/yapyak/commit/9e075909efdd4f51db257c76e8097b2b0b9e490c) Thanks [@spencemc](https://github.com/spencemc)! - Speed up builds of large apps. The Vite plugin now declares hook filters, so Vite and Rolldown skip `yapyak:transform` for modules it never rewrites (virtual modules, `?raw`/`?url`-style imports, and, when every `include` pattern stays inside the project root, every file outside it such as hoisted `node_modules`), skip `yapyak:compiler-runtime` for every import other than a processor's compiler-runtime specifiers, and skip the `yapyak/runtime` virtual module hooks for every other id. During `vite build`, the transform result for a file is also reused across environments, so a file the client build already transformed is not parsed again for SSR. A locale file change in watch mode clears that cache.
- Updated dependencies []:
  - yapyak@0.0.20

## 0.0.19

### Patch Changes

- [#43](https://github.com/yapyak/yapyak/pull/43) [`8023024`](https://github.com/yapyak/yapyak/commit/80230246f113266b7a8c1df0b123979106f0c3cf) Thanks [@spencemc](https://github.com/spencemc)! - Add `adoptDocumentLocale` config option so SSR apps can adopt the server-rendered `<html lang>` during browser initialization (after persistence and before `detectUserLocale`) to prevent hydration mismatches without affecting static SPAs.

- [`7bd7677`](https://github.com/yapyak/yapyak/commit/7bd76776564fa6af1159649ccb001790e803de4a) Thanks [@qwuide](https://github.com/qwuide)! - Require Node.js 22.23.4 or later. The October 2026 Node.js security releases shipped in 22.23.4 and 24.22.1, and Astro 7.4.2 declares `"node": ">=22.23.4"`, so `@yapyak/astro` already needs that version to build. Every package now declares the same `engines` range. See `BREAKING.md` for the upgrade steps.
- Updated dependencies [[`8023024`](https://github.com/yapyak/yapyak/commit/80230246f113266b7a8c1df0b123979106f0c3cf), [`08df832`](https://github.com/yapyak/yapyak/commit/08df832c2bb65b13c33f9f90d2cba4fd96c76d46), [`2064ea8`](https://github.com/yapyak/yapyak/commit/2064ea8071c4d3843ad0e0b6af139a89b40df8a6), [`b2fcd63`](https://github.com/yapyak/yapyak/commit/b2fcd636300845dd0a7edd680569275931ec0a66), [`046c0c7`](https://github.com/yapyak/yapyak/commit/046c0c72e15953428ec1442e06682ece1b872bbc), [`7bd7677`](https://github.com/yapyak/yapyak/commit/7bd76776564fa6af1159649ccb001790e803de4a), [`376aa0b`](https://github.com/yapyak/yapyak/commit/376aa0b493b82f78b3a48cebdd2fe62dc953c016)]:
  - yapyak@0.0.19

## 0.0.18

### Patch Changes

- [`54c7a3b`](https://github.com/yapyak/yapyak/commit/54c7a3b99566f5358e1918946539499758206f2f) Thanks [@qwuide](https://github.com/qwuide)! - Keep yapyak's runtime bundled when a framework externalizes it through a Vite environment. SvelteKit 3 with adapter-node 6 sets `noExternal: true` and lists the app's `dependencies` as `external` on the `ssr` environment, so `yapyak` was left to be loaded from `node_modules` on the server with no locales: `isLocale()` answered false, `setLocale()` was ignored, and every SSR page rendered the source language. The plugin now removes `yapyak` and `@yapyak/*` from `resolve.external` of every server environment in `configResolved`, in place of the legacy `ssr.external` field that Vite 8 only mirrors.
- Updated dependencies []:
  - yapyak@0.0.18

## 0.0.17

### Patch Changes

- Updated dependencies [[`77b74e1`](https://github.com/yapyak/yapyak/commit/77b74e1f88e5df7c7a28d729d00a9c14078f6c94)]:
  - yapyak@0.0.17

## 0.0.16

### Patch Changes

- [#28](https://github.com/yapyak/yapyak/pull/28) [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a) Thanks [@qwuide](https://github.com/qwuide)! - Leave the translations of a source file that does not parse untouched. The dev server kept a file's previous messages while it failed to parse, but a file that already failed when the server started had none, so the save loop moved its translations to the orphan cache until the file parsed again. The save loop now leaves the translations of every file that failed to parse on its last read in place.
- Updated dependencies [[`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`2c90812`](https://github.com/yapyak/yapyak/commit/2c9081231c15529f283fb09b6c7249cd1f1c65ea), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`d41cccc`](https://github.com/yapyak/yapyak/commit/d41cccca576e305ea407feaf33ee8445b880cc93), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a), [`e41e416`](https://github.com/yapyak/yapyak/commit/e41e416863776c3ba4d74144bd70ecaf4ff0801a)]:
  - yapyak@0.0.16

## 0.0.15

### Patch Changes

- [`4ce29e8`](https://github.com/yapyak/yapyak/commit/4ce29e87a770fad18e42b12aea7ec09a60b0d23b) Thanks [@qwuide](https://github.com/qwuide)! - Follow the active locale under React Compiler. React Compiler caches a value until one of its reactive inputs changes, and the active locale is none of them, so a compiled component kept its first `t()` results, `format` output, and helper results after a locale change. `@yapyak/react` now ships a compiler runtime at `@yapyak/react/compiler-runtime/internal`, whose memo cache subscribes the component to the active locale and clears its slots when the locale or a dev-time translation changes, and the Vite plugin resolves `react/compiler-runtime` to it for the files it compiles. Processors declare the replacement through the new `runtime.compilerRuntime` field. On the server the module resolves to React's compiler runtime through the `react-server` condition.

- [`83282fa`](https://github.com/yapyak/yapyak/commit/83282faceeb54699b47897bf3745e1e30c102351) Thanks [@qwuide](https://github.com/qwuide)! - Separate the source locale from the default locale. `defaultLocale` named both the language of the `t()` source strings and the locale a visitor gets when nothing else decides, so a project written in English for Swedish users had no way to start in Swedish without also treating Swedish as the source. The new `sourceLocale` option holds the source language and defaults to `defaultLocale`, so existing configs behave as before. `defaultLocale` is now only the locale that applies when no persisted or detected locale matches, and `yapyak status` marks the source locale as `(source)`.

- [`216aa29`](https://github.com/yapyak/yapyak/commit/216aa29eccef60f3e4f5afd9af3f4fc92d378b01) Thanks [@qwuide](https://github.com/qwuide)! - Subscribe every component to locale changes. The component hook was injected only into components that called `t()`, so a component whose locale-dependent output came from a `format` read or from a helper in another module re-rendered on a locale change only when a parent re-rendered it, and `React.memo` or a `children` prop could stop that. The compiler now injects the hook into every component and custom hook, which is a capitalized or `use`-prefixed function that holds JSX, calls a hook, or reads `t()` or `format`, and the Vite plugin transforms files without `t()` calls when the processor declares a component hook.

- [`3481723`](https://github.com/yapyak/yapyak/commit/34817232251735ba0f6e4927a1aca8c74484160c) Thanks [@qwuide](https://github.com/qwuide)! - Run yapyak's transform ahead of other plugins' transforms. A tool that rewrites components in the same phase, such as React Compiler, ran before yapyak whenever its plugin came earlier in `plugins`, which is the order the installation guide shows, and compiled the source before yapyak had rewritten the `t()` calls and injected its hook. The transform now declares `order: 'pre'`, so React Compiler compiles yapyak's output in either plugin order.
- Updated dependencies [[`4ce29e8`](https://github.com/yapyak/yapyak/commit/4ce29e87a770fad18e42b12aea7ec09a60b0d23b), [`83282fa`](https://github.com/yapyak/yapyak/commit/83282faceeb54699b47897bf3745e1e30c102351), [`8dbe2cf`](https://github.com/yapyak/yapyak/commit/8dbe2cf8bcb864acc2b22a9415e12d5ba3b424a2), [`216aa29`](https://github.com/yapyak/yapyak/commit/216aa29eccef60f3e4f5afd9af3f4fc92d378b01)]:
  - yapyak@0.0.15

## 0.0.14

### Patch Changes

- [`5a0dede`](https://github.com/yapyak/yapyak/commit/5a0dede515c2f568b9e5ef84707922bbeb981b1e) Thanks [@qwuide](https://github.com/qwuide)! - Add the keywords the ecosystem directories index on. The Vite plugin registry pulls plugins from npm daily by the `vite-plugin` keyword, and the Astro integrations library pulls weekly by `astro-integration`, so neither package was listed without them.

- Updated dependencies [[`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a), [`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a)]:
  - yapyak@0.0.14

## 0.0.13

### Patch Changes

- Updated dependencies []:
  - yapyak@0.0.13

## 0.0.12

### Patch Changes

- [`91b135c`](https://github.com/yapyak/yapyak/commit/91b135c728219863c49fe40dfa6328d022443995) Thanks [@qwuide](https://github.com/qwuide)! - Add `ambientBindings` to the processor contract. A processor can declare names that bind to yapyak in files that leave them unbound, with local declarations and destructures still shadowing them. `processors` also accepts nested arrays, so a factory covering several file formats returns a list.

- [`c66b92a`](https://github.com/yapyak/yapyak/commit/c66b92a8f57ef242d57ed76588cd252ffe349b48) Thanks [@qwuide](https://github.com/qwuide)! - Add a top-level `types` field beside `exports` in every published package. Tools that reference the package directory rather than the bare specifier — a relativized `typeof import()` in a generated declaration, a tsconfig `paths` entry pointing at the package root — now resolve the types instead of silently landing on `any`.

- [`1ed9529`](https://github.com/yapyak/yapyak/commit/1ed9529145dc146ee4b6461ca6f42ee5480390e3) Thanks [@qwuide](https://github.com/qwuide)! - Add a `root` option that points the plugin at the project directory when the bundler roots Vite somewhere else, and watch the locales directory even when it sits outside the bundler root.

- Updated dependencies [[`3f650aa`](https://github.com/yapyak/yapyak/commit/3f650aadff02816ae37bded75c31b583b8e7879a), [`3f43a37`](https://github.com/yapyak/yapyak/commit/3f43a37623ab3d8f4ef5ef90d69945a2094be49a), [`5adeaa9`](https://github.com/yapyak/yapyak/commit/5adeaa953ccf94919078c529976d23311fc40837), [`56dcc76`](https://github.com/yapyak/yapyak/commit/56dcc76871dae9fe6c9fd0fc4bec00339bd2e827), [`5b3afcf`](https://github.com/yapyak/yapyak/commit/5b3afcfc4b78342eeedacf1d1b123281a54e8e57), [`91b135c`](https://github.com/yapyak/yapyak/commit/91b135c728219863c49fe40dfa6328d022443995), [`c66b92a`](https://github.com/yapyak/yapyak/commit/c66b92a8f57ef242d57ed76588cd252ffe349b48)]:
  - yapyak@0.0.12

## 0.0.11

### Patch Changes

- Updated dependencies [[`3cccfd0`](https://github.com/yapyak/yapyak/commit/3cccfd0bf301d10d3ad4eb25a95dfdbf26b33e9c), [`c6798e7`](https://github.com/yapyak/yapyak/commit/c6798e73a04279f6732aad0d6649e9c2e685c03f)]:
  - yapyak@0.0.11

## 0.0.10

### Patch Changes

- [`ebcf3f0`](https://github.com/yapyak/yapyak/commit/ebcf3f0e04264fd00520bac2275fc285d101f353) Thanks [@qwuide](https://github.com/qwuide)! - Rename `preserveTranslationsOnRename` to `preserveTranslationsOnSourceEdit`. The option governs a single case: a source string edited in place, where the existing translation either follows the new string or the string is treated as new. File moves and deleted-then-restored strings are covered by the orphan cache no matter what the option says, so the old name promised more than the option delivered — "rename" reads as a file rename, the one case it never touched. The default is unchanged: `true` without a translator, `false` with one. Setting `preserveTranslationsOnRename` is a type error now; rename the key. Migration steps are in BREAKING.md.

- [`93053a1`](https://github.com/yapyak/yapyak/commit/93053a1c0d039a2906593ab7b4c4e86d65b6bfa5) Thanks [@qwuide](https://github.com/qwuide)! - Move `examples` from `defineConfig` to the translator. Everything that shapes what a translator receives — `context`, `voice`, `glossary` — is a translator option, while the example count sat in `defineConfig` and the config layer reached into `translator.context` to pick its default. `examples` is now an option on the shipped translators and on `createTranslator`: `anthropic({ apiKey, examples: 5 })`. The default is unchanged: `5`, or `0` when the translator's `context` is `'none'`. Setting `examples` in `defineConfig` is a type error now; move the value into the translator's options. Migration steps are in BREAKING.md.

- [`287e33e`](https://github.com/yapyak/yapyak/commit/287e33ed8f526beda2d0c195a0d80d911fea4e54) Thanks [@qwuide](https://github.com/qwuide)! - Rename `syncHtmlLang` to `syncHtmlAttributes` and sync `<html dir>` alongside `<html lang>`. The option kept the language attribute current but left the direction alone, so a right-to-left locale rendered in the wrong direction unless the app set `dir` itself. Enabled, it now writes both attributes on init and on every switch, deriving the direction from the locale's script via likely subtags: `rtl` for Arabic, Hebrew, Thaana and the other right-to-left scripts, `ltr` otherwise. The derivation ships as a new public `getTextDirection(locale)` for rendering the attributes server-side, and the SvelteKit handle now replaces a `%yapyak.dir%` placeholder next to `%yapyak.lang%`. Setting `syncHtmlLang` is a type error now; rename the key. Migration steps are in BREAKING.md.

- Updated dependencies [[`7b7d19b`](https://github.com/yapyak/yapyak/commit/7b7d19b488e9e83ad251be03946568864c48933a), [`ebcf3f0`](https://github.com/yapyak/yapyak/commit/ebcf3f0e04264fd00520bac2275fc285d101f353), [`b7852de`](https://github.com/yapyak/yapyak/commit/b7852deef88c33949d9165e1e8466ec4d6aa401a), [`93053a1`](https://github.com/yapyak/yapyak/commit/93053a1c0d039a2906593ab7b4c4e86d65b6bfa5), [`287e33e`](https://github.com/yapyak/yapyak/commit/287e33ed8f526beda2d0c195a0d80d911fea4e54)]:
  - yapyak@0.0.10

## 0.0.9

### Patch Changes

- Updated dependencies [[`0b8aa25`](https://github.com/yapyak/yapyak/commit/0b8aa25dff2a894c96cc1041f40f4e2bb3b798b3)]:
  - yapyak@0.0.9

## 0.0.8

### Patch Changes

- Updated dependencies [[`d3ad210`](https://github.com/yapyak/yapyak/commit/d3ad210a72f5068fa52b83654f7725b92f12bf54), [`9e397d1`](https://github.com/yapyak/yapyak/commit/9e397d17aa18fcbc0791169e7bb4f4082c6e5aa9), [`620e004`](https://github.com/yapyak/yapyak/commit/620e004a6830525d8f2f7e3a2647a590f0335edd), [`590291f`](https://github.com/yapyak/yapyak/commit/590291f5ce9b50357c5181f5702f0d1007a9123f), [`9d0f071`](https://github.com/yapyak/yapyak/commit/9d0f071e733379dd9fd285f4660cd52ccba089b4), [`7afe3de`](https://github.com/yapyak/yapyak/commit/7afe3de8d7355450928f3c513f04b6f1877d7135), [`acc8102`](https://github.com/yapyak/yapyak/commit/acc81020525122cdf97087956b9e428967166bcf), [`975476e`](https://github.com/yapyak/yapyak/commit/975476e4af8e50df9c55331de9675332bae06073), [`1a9051e`](https://github.com/yapyak/yapyak/commit/1a9051e9d959b77427845499c34ad741a8f6fe17), [`6fae207`](https://github.com/yapyak/yapyak/commit/6fae207d80007c18872a9a69dda6f1ee66da9892), [`868621d`](https://github.com/yapyak/yapyak/commit/868621d0671f6fa43a74727b25a080de21148d2d)]:
  - yapyak@0.0.8

## 0.0.7

### Patch Changes

- [`837fe2c`](https://github.com/yapyak/yapyak/commit/837fe2c2cd82741693564fbadb02a92f8ca3dc14) Thanks [@qwuide](https://github.com/qwuide)! - Leave a source file that does not parse to the framework plugin. yapyak transforms raw files before the framework compiler runs, so a syntax error in a `.svelte` or `.astro` file failed the yapyak transform first and the file never reached the plugin that reports such errors well. The dev overlay named yapyak for a mistake in your own file, without the code frame the framework would have shown, and it did so on every keystroke that left the file briefly invalid. The parse failure is now skipped in the bundler and the file passes through untouched. `yapyak check` still reports it, since there no other tool reads the file.

- [`fc2ce49`](https://github.com/yapyak/yapyak/commit/fc2ce49547c4dd8749cac494c933008f6b19f14f) Thanks [@qwuide](https://github.com/qwuide)! - Keep the messages of a source file that stops parsing. Saving a file with a syntax error read as a file holding no messages, so its translations were moved out of the locale files into the orphan cache and back again on the next working save. The dev server now leaves such a file alone until it parses, and the locale files stay untouched while you fix the syntax.

- Updated dependencies [[`28e2993`](https://github.com/yapyak/yapyak/commit/28e2993e0f59cdf7ed5484081c3e02e1cf5bcbd8), [`1f0fe13`](https://github.com/yapyak/yapyak/commit/1f0fe130ac5c64646145cf4a8388959fe29640f5), [`e00d698`](https://github.com/yapyak/yapyak/commit/e00d698ff0c565e685e76a98f8d7433fa8fd36ab), [`89660e1`](https://github.com/yapyak/yapyak/commit/89660e16d182ca681b437fc29cb8ed56467c60a1)]:
  - yapyak@0.0.7

## 0.0.6

### Patch Changes

- [`3019f62`](https://github.com/yapyak/yapyak/commit/3019f627b66265c100454f9e7c86439e903fbf81) Thanks [@qwuide](https://github.com/qwuide)! - Invalidate every module graph — including the client — when a locale file changes, instead of force-reloading server environments. Reloaded pages no longer hydrate with stale cached translations, and Astro's dev server no longer breaks on locale file saves.

- [`ddcdba5`](https://github.com/yapyak/yapyak/commit/ddcdba5e2b9f2a0c85840bb9c4be74125fbdb57d) Thanks [@qwuide](https://github.com/qwuide)! - Read locale files from disk at render time in dev-time SSR via the new `yapyak/dev` subpath. Server-rendered pages now pick up locale file edits on the next request instead of serving stale translations until the dev server restarts.

- Updated dependencies [[`ddcdba5`](https://github.com/yapyak/yapyak/commit/ddcdba5e2b9f2a0c85840bb9c4be74125fbdb57d)]:
  - yapyak@0.0.6

## 0.0.5

### Patch Changes

- [`0a642a7`](https://github.com/yapyak/yapyak/commit/0a642a79fda9329607e8589dfd122280cda1198f) Thanks [@qwuide](https://github.com/qwuide)! - Fix server-rendered pages keeping the source string after a translation arrives.

  The dev server refreshed its own catalog and patched the browser, but left the server environments holding the module they had evaluated before the translation landed. Server-rendered apps kept the untranslated string until the dev server restarted.

- Updated dependencies []:
  - yapyak@0.0.5

## 0.0.4

### Patch Changes

- Updated dependencies []:
  - yapyak@0.0.4

## 0.0.3

### Patch Changes

- Updated dependencies [[`66f1457`](https://github.com/yapyak/yapyak/commit/66f1457345bf62392906e51fe687e488bde430dc), [`4807ab7`](https://github.com/yapyak/yapyak/commit/4807ab79dcd38c2cf764755afc137b0138a9bda7), [`72c4ff1`](https://github.com/yapyak/yapyak/commit/72c4ff14cdb15b3351a2c01e58bec3880827725e), [`d5a21c5`](https://github.com/yapyak/yapyak/commit/d5a21c58a09ed35ce1223595493324a68d1042bb), [`1d78383`](https://github.com/yapyak/yapyak/commit/1d78383f04db53b0604f55c609c939eb2e28ea62), [`246ea2b`](https://github.com/yapyak/yapyak/commit/246ea2b465f405d133be8cfe60ae8545d502eea6), [`b82db6c`](https://github.com/yapyak/yapyak/commit/b82db6c1eeb8ccda662251a85d29b0831100e36b), [`9756b8e`](https://github.com/yapyak/yapyak/commit/9756b8e7ccdd1173a78d4fc393a5015a53cd1122), [`db2f4ef`](https://github.com/yapyak/yapyak/commit/db2f4ef4306a0b307e243e41154e521375b86db9), [`70a100d`](https://github.com/yapyak/yapyak/commit/70a100dec3ffdd7f585b470f432a548af1183549), [`954fd7b`](https://github.com/yapyak/yapyak/commit/954fd7b7e88840c3f8ef3fd90d88cfcf122f12dd), [`961c582`](https://github.com/yapyak/yapyak/commit/961c582c8a6c35f7966876dcfe415cb8493e3f8b)]:
  - yapyak@0.0.3

## 0.0.2

### Patch Changes

- [`d82fcdb`](https://github.com/yapyak/yapyak/commit/d82fcdbb9013d2c0227fa6c828c953e1ff7111b4) Thanks [@qwuide](https://github.com/qwuide)! - Vite no longer pre-bundles yapyak's runtime modules. The first `vite dev` request stops reloading the page, and React apps stop logging `Invalid hook call` on the first render.

- Updated dependencies [[`b762202`](https://github.com/yapyak/yapyak/commit/b7622024db3a938ceeeacf2c8c91168c9669aa63), [`d82fcdb`](https://github.com/yapyak/yapyak/commit/d82fcdbb9013d2c0227fa6c828c953e1ff7111b4)]:
  - yapyak@0.0.2

## 0.0.1

### Patch Changes

- [`8823a59`](https://github.com/yapyak/yapyak/commit/8823a59372ae43dcf39578c5177f2d806723cba3) Thanks [@qwuide](https://github.com/qwuide)! - Initial release.

- Updated dependencies [[`8823a59`](https://github.com/yapyak/yapyak/commit/8823a59372ae43dcf39578c5177f2d806723cba3)]:
  - yapyak@0.0.1
