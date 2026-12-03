# Security policy

## Reporting a vulnerability

Please **don't** open a public issue for security problems.

Report it privately through [GitHub's private vulnerability reporting](https://github.com/Priyanshu-byte-coder/contributor-magnet/security/advisories/new). Include what you found, how to reproduce it, and the impact you expect.

You'll get an acknowledgement within 3 days. We'll keep you updated while we fix it and credit you in the advisory unless you'd rather stay anonymous.

## Supported versions

Only the latest version on `main` gets fixes. The workflows in `skills/magnet-bots/templates/workflows` matter most: they run with write access in other people's repos, so report anything that could let untrusted input reach a script or a token.
