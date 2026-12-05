---
'yapyak': patch
---

End a translate batch at the first `TranslatorAuthError`. Rejected credentials fail every chunk the same way, and the batch still sent each one. It now sends no chunk after the error and reports every remaining chunk with it through `onChunkError`.
