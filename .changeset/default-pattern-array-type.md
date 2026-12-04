---
'yapyak': patch
---

Type `DEFAULT_EXCLUDE` and `DEFAULT_INCLUDE` as `string[]` instead of `FilterPattern` so spreading them (`[...DEFAULT_EXCLUDE, 'legacy']`) typechecks without an `Array.isArray` guard.
