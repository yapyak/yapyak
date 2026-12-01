---
'yapyak': patch
---

Write throttled progress updates (every 15 seconds) in non-TTY / CI mode instead of dropping `spinner.update()` calls, so long-running CLI translation commands report progress in CI logs.
