# Contributing to contributor-magnet

Thanks for being here! This project is about making open source easier to join, so first-time contributors are especially welcome. This guide gets you from zero to a merged pull request.

## The short version

1. Find an [unassigned good first issue](https://github.com/Priyanshu-byte-coder/contributor-magnet/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22+no%3Aassignee).
2. Comment `/assign` (or just "can I work on this?"). A bot assigns you if it's free.
3. Make the change on a branch and open a PR that says `Closes #<issue>`.
4. A maintainer reviews within 3 days.

## What's most useful

- **Program updates.** Programs change every season. New programs, corrected dates and dead links in [`programs.md`](skills/magnet-programs/references/programs.md) are always welcome. Link the official source for every date you add.
- **Audit checks.** A new check in [`checks.mjs`](skills/magnet-audit/scripts/checks.mjs) with a test, a reason in [`scoring.md`](skills/magnet-audit/references/scoring.md), and a fix that points to a skill. Points must still add up to 100, so say which check gives points up.
- **Bot improvements.** Fixes and new options for the workflows in [`templates/workflows`](skills/magnet-bots/templates/workflows), with a test in `test/workflows.test.mjs` when behaviour changes.
- **Playbook lessons.** What worked or failed in your repo, with numbers if you have them.
- **Skill wording.** If an agent misread a `SKILL.md`, the fix is often one clearer sentence.

## Claiming issues

- **Get assigned before you start.** Comment `/assign` on the issue.
- **7 days to open a PR.** After that the issue is unassigned automatically so others can take it. A draft PR or a progress comment resets the clock.
- **At most 5 open issues at a time.**
- **Can't finish?** Comment `/unassign`. No hard feelings, ever.

## Setting up

You need Node 22 for the test runner (the scripts themselves run on Node 18+). There's nothing to install: no dependencies, no keys.

```bash
git clone https://github.com/<your-username>/contributor-magnet.git
cd contributor-magnet
npm run lint && npm test
```

Try the audit on the examples or any public repo:

```bash
node skills/magnet-audit/scripts/audit.mjs examples/quiet-repo --offline --out /tmp/report
node skills/magnet-audit/scripts/audit.mjs --repo owner/name --out /tmp/report   # needs network; uses gh auth if logged in
```

No environment variables are needed. Scripts that write to GitHub (`labels.mjs`, `file-issues.mjs`, `merge-chain.mjs`) need the [GitHub CLI](https://cli.github.com/) logged in; test them against a repo you own, and use their dry-run modes.

## Making the change

- Branch from `main`: `git checkout -b fix/123-short-description`.
- Keep the PR to its issue.
- Scripts stay **zero-dependency** and run on Node 18+.
- Workflows: config in the `env:` block, read event data from `context.payload` (never `${{ }}` inside a script), no `actions/checkout` under `pull_request_target`. The tests check these.
- Skill files: plain, specific sentences. Every factual claim (program dates, numbers) needs a source.
- Commit messages: `type: short summary` (for example `fix: handle repos without a default branch`).

## Issue labels

| Label | What it means |
|---|---|
| `good first issue` | Small and well scoped, with pointers to the files involved |
| `help wanted` | Bigger work we'd love help with |
| `level: beginner` / `intermediate` / `advanced` | How much context the work needs |

## What reviewers look for

- It solves the linked issue and nothing else.
- `npm run lint` and `npm test` pass, and new behaviour has a test that fails without the change.
- Code reads like the code around it.
- You can explain every line.

## AI policy

AI tools are fine for code, docs and research. Your PR is reviewed like any other, and you must be able to explain every line of it. Program dates and facts you add must be checked against the official source, not taken from a model.

## Recognition

Every merged contributor appears on the contributors list, and first-timers are thanked by name in the monthly shoutout.

## Code of conduct

Be kind. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md).
