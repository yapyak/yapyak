---
'yapyak': patch
---

Read `.env` in `yapyak.config.ts` through `readEnv`. yapyak loaded `.env.local` and `.env` into `process.env` before it ran the config, and the values stayed there: every process yapyak started inherited them, so an `ANTHROPIC_API_KEY` kept for `anthropic()` moved each `claudeCode()` run onto API billing. `readEnv(import.meta.url)`, a new export of `yapyak/config`, returns the environment variables joined with `.env.local` and `.env` next to the config, and `process.env` holds only what the shell or CI set. See `BREAKING.md` for the upgrade steps.
