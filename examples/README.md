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

## Python CLI

Both Python directories contain the same offline word counter. The finished copy adds a Python-specific setup, a sample environment file and pytest coverage. The community files use the same fictional `acme` owner as the Node examples. Workflows inside these examples are fixtures and do not run in the parent repository.

| | `python-quiet/` | `python-magnet/` |
|---|---|---|
| Run | `python wordcount.py "hello world"` | Same command, plus a worked example |
| Environment | Mentions a label without naming the variable | Documents `COUNT_LABEL` in the README and `.env.example` |
| Setup | Undocumented | Virtual environment, pip, pytest and Python CI |
| Score (files only) | 2 | 100 |

From the repository root:

```bash
node skills/magnet-audit/scripts/audit.mjs examples/python-quiet --offline --out /tmp/python-before
node skills/magnet-audit/scripts/audit.mjs examples/python-magnet --offline --out /tmp/python-after
cd examples/python-magnet
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest
```
