# Examples

Two copies of the same small CLI, before and after a full `/magnet` run.

| | `quiet-repo/` | `magnet-repo/` |
|---|---|---|
| README | Two lines | Demo, contributor section, first PR in 15 minutes, contributors wall |
| CONTRIBUTING, code of conduct, security policy | None | Filled in from the project |
| Issue forms, PR template | None | Bug, feature, maintainer task with difficulty; PR template |
| Bots | None | Claim, idle claims, welcome, thanks, labels, duplicates, hygiene, stale, shoutout |
| Setup | Undocumented | `npm install && npm test`, devcontainer, CI |
| Score (files only) | 6 | 100 |

Try the audit on both:

```bash
node skills/magnet-audit/scripts/audit.mjs examples/quiet-repo --offline --out /tmp/before
node skills/magnet-audit/scripts/audit.mjs examples/magnet-repo --offline --out /tmp/after
```

Or point your agent at a copy of `quiet-repo/` and ask it to run `/magnet`.
