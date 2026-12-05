---
'@yapyak/claude-code': patch
---

Throw a `TranslatorAuthError` that names the cause when the `claude` CLI reports "Credit balance is too low". The failure surfaced as "`claude` reported an error (success). Credit balance is too low", which said neither that the CLI bills an API account nor how to fix it. The message now says that the CLI bills an API account and how to move it back to the Claude subscription, and a reported error no longer prints the CLI's `success` subtype.
