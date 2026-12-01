---
'@yapyak/react': patch
'@yapyak/vite': patch
'yapyak': patch
---

Track render nesting in `useYapyak()` with a post-transform `try`/`finally` guard so components called as plain functions across modules or through callbacks take no extra hook slots, without interfering with React Compiler.
