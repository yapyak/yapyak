---
'yapyak': patch
---

Halve and retry a translation chunk in `createTranslator` when the provider returns an array whose length does not match the requested item count, so merged or dropped items recover automatically instead of failing the whole chunk.
