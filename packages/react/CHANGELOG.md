# @yapyak/react

## 0.0.20

### Patch Changes

- Updated dependencies []:
  - yapyak@0.0.20

## 0.0.19

### Patch Changes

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

- [`4ce29e8`](https://github.com/yapyak/yapyak/commit/4ce29e87a770fad18e42b12aea7ec09a60b0d23b) Thanks [@qwuide](https://github.com/qwuide)! - Follow the active locale under React Compiler. React Compiler caches a value until one of its reactive inputs changes, and the active locale is none of them, so a compiled component kept its first `t()` results, `format` output, and helper results after a locale change. `@yapyak/react` now ships a compiler runtime at `@yapyak/react/compiler-runtime/internal`, whose memo cache subscribes the component to the active locale and clears its slots when the locale or a dev-time translation changes, and the Vite plugin resolves `react/compiler-runtime` to it for the files it compiles. Processors declare the replacement through the new `runtime.compilerRuntime` field. On the server the module resolves to React's compiler runtime through the `react-server` condition.

- [`8dbe2cf`](https://github.com/yapyak/yapyak/commit/8dbe2cf8bcb864acc2b22a9415e12d5ba3b424a2) Thanks [@qwuide](https://github.com/qwuide)! - Subscribe React hooks in `.ts` and `.js` files to locale changes. The React processor handled `.tsx` and `.jsx` files only, so a custom hook in a `.ts` file that called `t()` got no subscription of its own and updated only when a parent re-rendered it, which React Compiler prevents. The processor now handles `.ts` and `.js` files too, where a function counts as a hook only when its name starts with `use`. For custom processors, a function in a file that cannot hold JSX is eligible for the component hook only when its name also matches `evidencePattern`.
- Updated dependencies [[`4ce29e8`](https://github.com/yapyak/yapyak/commit/4ce29e87a770fad18e42b12aea7ec09a60b0d23b), [`83282fa`](https://github.com/yapyak/yapyak/commit/83282faceeb54699b47897bf3745e1e30c102351), [`8dbe2cf`](https://github.com/yapyak/yapyak/commit/8dbe2cf8bcb864acc2b22a9415e12d5ba3b424a2), [`216aa29`](https://github.com/yapyak/yapyak/commit/216aa29eccef60f3e4f5afd9af3f4fc92d378b01)]:
  - yapyak@0.0.15

## 0.0.14

### Patch Changes

- [`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a) Thanks [@qwuide](https://github.com/qwuide)! - Subscribe every React component to locale changes regardless of how it is written. The compiler previously injected the locale subscription only into named function declarations and block-bodied arrows, so components written as concise arrows, wrapped in `memo`-style calls, returned from higher-order components, or held in object properties rendered once and never updated on a locale switch. The compiler now finds the component for every `t()` call by walking up from the call itself, accepting a function either by its name or by evidence in its body, so custom wrappers work without any configured list. The injected hook is also emitted under a `use`-prefixed name so React Fast Refresh counts it in its hook signature.

- Updated dependencies [[`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a), [`e5cecf8`](https://github.com/yapyak/yapyak/commit/e5cecf85d07c478efe09fcfd0f433c78b63b344a)]:
  - yapyak@0.0.14

## 0.0.13

### Patch Changes

- Updated dependencies []:
  - yapyak@0.0.13

## 0.0.12

### Patch Changes

- [`c66b92a`](https://github.com/yapyak/yapyak/commit/c66b92a8f57ef242d57ed76588cd252ffe349b48) Thanks [@qwuide](https://github.com/qwuide)! - Add a top-level `types` field beside `exports` in every published package. Tools that reference the package directory rather than the bare specifier — a relativized `typeof import()` in a generated declaration, a tsconfig `paths` entry pointing at the package root — now resolve the types instead of silently landing on `any`.

- Updated dependencies [[`3f650aa`](https://github.com/yapyak/yapyak/commit/3f650aadff02816ae37bded75c31b583b8e7879a), [`3f43a37`](https://github.com/yapyak/yapyak/commit/3f43a37623ab3d8f4ef5ef90d69945a2094be49a), [`5adeaa9`](https://github.com/yapyak/yapyak/commit/5adeaa953ccf94919078c529976d23311fc40837), [`56dcc76`](https://github.com/yapyak/yapyak/commit/56dcc76871dae9fe6c9fd0fc4bec00339bd2e827), [`5b3afcf`](https://github.com/yapyak/yapyak/commit/5b3afcfc4b78342eeedacf1d1b123281a54e8e57), [`91b135c`](https://github.com/yapyak/yapyak/commit/91b135c728219863c49fe40dfa6328d022443995), [`c66b92a`](https://github.com/yapyak/yapyak/commit/c66b92a8f57ef242d57ed76588cd252ffe349b48)]:
  - yapyak@0.0.12

## 0.0.11

### Patch Changes

- Updated dependencies [[`3cccfd0`](https://github.com/yapyak/yapyak/commit/3cccfd0bf301d10d3ad4eb25a95dfdbf26b33e9c), [`c6798e7`](https://github.com/yapyak/yapyak/commit/c6798e73a04279f6732aad0d6649e9c2e685c03f)]:
  - yapyak@0.0.11

## 0.0.10

### Patch Changes

- [`2623d20`](https://github.com/yapyak/yapyak/commit/2623d207b211f31c99706ee7da71eb31ff967365) Thanks [@qwuide](https://github.com/qwuide)! - Add a `useTextDirection()` hook returning the text direction of the current locale as a reactive read-only value. Rendering `<html dir>` in a server-rendered root previously meant deriving the direction manually from `useLocale()`; the hook subscribes to locale changes and re-renders only when the direction itself changes.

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

- Updated dependencies [[`28e2993`](https://github.com/yapyak/yapyak/commit/28e2993e0f59cdf7ed5484081c3e02e1cf5bcbd8), [`1f0fe13`](https://github.com/yapyak/yapyak/commit/1f0fe130ac5c64646145cf4a8388959fe29640f5), [`e00d698`](https://github.com/yapyak/yapyak/commit/e00d698ff0c565e685e76a98f8d7433fa8fd36ab), [`89660e1`](https://github.com/yapyak/yapyak/commit/89660e16d182ca681b437fc29cb8ed56467c60a1)]:
  - yapyak@0.0.7

## 0.0.6

### Patch Changes

- Updated dependencies [[`ddcdba5`](https://github.com/yapyak/yapyak/commit/ddcdba5e2b9f2a0c85840bb9c4be74125fbdb57d)]:
  - yapyak@0.0.6

## 0.0.5

### Patch Changes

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

- Updated dependencies [[`b762202`](https://github.com/yapyak/yapyak/commit/b7622024db3a938ceeeacf2c8c91168c9669aa63), [`d82fcdb`](https://github.com/yapyak/yapyak/commit/d82fcdbb9013d2c0227fa6c828c953e1ff7111b4)]:
  - yapyak@0.0.2

## 0.0.1

### Patch Changes

- [`8823a59`](https://github.com/yapyak/yapyak/commit/8823a59372ae43dcf39578c5177f2d806723cba3) Thanks [@qwuide](https://github.com/qwuide)! - Initial release.

- Updated dependencies [[`8823a59`](https://github.com/yapyak/yapyak/commit/8823a59372ae43dcf39578c5177f2d806723cba3)]:
  - yapyak@0.0.1
