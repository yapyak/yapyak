---
'@yapyak/vite': patch
---

Speed up builds of large apps. The Vite plugin now declares hook filters, so Vite and Rolldown skip `yapyak:transform` for modules it never rewrites (virtual modules, `?raw`/`?url`-style imports, and, when every `include` pattern stays inside the project root, every file outside it such as hoisted `node_modules`), skip `yapyak:compiler-runtime` for every import other than a processor's compiler-runtime specifiers, and skip the `yapyak/runtime` virtual module hooks for every other id. During `vite build`, the transform result for a file is also reused across environments, so a file the client build already transformed is not parsed again for SSR. A locale file change in watch mode clears that cache.
