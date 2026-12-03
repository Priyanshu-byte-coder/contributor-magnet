# Contributing to {{PROJECT}}

Thanks for being here! {{PROJECT}} is built by {{CONTRIBUTOR_COUNT}} people like you, and first-time contributors are genuinely welcome. This guide gets you from zero to a merged pull request.

## The short version

1. Find an [unassigned good first issue](https://github.com/{{OWNER}}/{{REPO}}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22+no%3Aassignee).
2. Comment `/assign` (or just "can I work on this?"). A bot assigns you if it's free.
3. Set up the project (below), make the change on a branch, and open a PR that says `Closes #<issue>`.
4. A maintainer reviews within {{REVIEW_TIME}}.

## Claiming issues

- **Get assigned before you start.** Comment `/assign` on the issue. Unassigned PRs are reviewed, but if someone else holds the issue, theirs comes first.
- **{{DAYS_LIMIT}} days to open a PR.** After that the issue is unassigned automatically so others can take it. A draft PR or a quick progress comment resets the clock.
- **At most {{MAX_OPEN}} open issues at a time.** Done with one? Take the next.
- **Can't finish?** Comment `/unassign`. No hard feelings, ever.

## Setting up

{{SETUP_INTRO}}

```bash
git clone https://github.com/<your-username>/{{REPO}}.git
cd {{REPO}}
{{INSTALL_COMMAND}}
{{RUN_COMMAND}}
```

{{ENV_SECTION}}

Before you push:

```bash
{{CHECK_COMMAND}}
```

Stuck on setup? Ask in [Discussions](https://github.com/{{OWNER}}/{{REPO}}/discussions). Setup questions mean the docs need work, so they're always welcome.

## Making the change

- Branch from `{{DEFAULT_BRANCH}}`: `git checkout -b fix/123-short-description`.
- Keep the PR to its issue. Unrelated cleanups go in their own PR.
- Add or update tests for behaviour changes.
- For visible changes, add before and after screenshots.
- Commit messages: `type: short summary` (for example `fix: handle empty config`). Types: feat, fix, docs, test, refactor, perf, ci, chore.

## Issue labels

| Label | What it means |
|---|---|
| `good first issue` | Small and well scoped, with pointers to the files involved |
| `help wanted` | Bigger work we'd love help with |
| `first-timers-only` | Saved for someone's very first contribution here |
| `level: beginner` / `intermediate` / `advanced` | How much context the work needs |

## What reviewers look for

- It solves the linked issue and nothing else.
- It works: CI is green and you've tried it yourself.
- Tests cover the change, and they fail without it.
- Code reads like the code around it.
- You can explain every line.

We merge what makes the project better for its users. Sometimes that means a polite "not right now" for a working change that doesn't fit; it's never a judgement of you.

## AI policy

{{AI_POLICY}}

## Recognition

Every merged contributor appears on the contributors wall in the README. {{RECOGNITION_EXTRA}}

## Code of conduct

Be kind. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md); report problems to {{CONTACT}}.
