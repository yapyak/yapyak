---
'@yapyak/nuxt': patch
'@yapyak/vite': patch
'yapyak': patch
---

Add `adoptDocumentLocale` config option so SSR apps can adopt the server-rendered `<html lang>` during browser initialization (after persistence and before `detectUserLocale`) to prevent hydration mismatches without affecting static SPAs.
