# README blocks for contributors

Copy, adapt, and replace every placeholder with something true. `OWNER/REPO` appears throughout.

## Badge row (top of README)

```markdown
[![Contributors](https://img.shields.io/github/contributors/OWNER/REPO?color=brightgreen)](https://github.com/OWNER/REPO/graphs/contributors)
[![Good first issues](https://img.shields.io/github/issues/OWNER/REPO/good%20first%20issue?label=good%20first%20issues&color=7057ff)](https://github.com/OWNER/REPO/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22+no%3Aassignee)
[![Contributor Magnet score](https://img.shields.io/badge/contributor%20magnet-SCORE%2F100-COLOR)](https://github.com/Priyanshu-byte-coder/contributor-magnet)
```

The score badge comes from `magnet-audit` (`report.md` has the exact line).

## Stats strip

```markdown
<div align="center">

| 120+ contributors | 400+ merged PRs | 90+ forks | 100% open source |
| :---: | :---: | :---: | :---: |

</div>
```

Round down. Update when you cross a milestone; it doubles as a reason to post.

## For contributors

```markdown
## For contributors

PROJECT is one of the friendliest places to land your first, or fiftieth, open-source pull request.

**Why build here**

- **Real users, real impact.** Your change ships to LIVE_THING, and your avatar joins the contributors wall below.
- **A stack worth learning.** STACK.
- **Fun problems.** WHAT_IS_INTERESTING, not only CRUD.
- **People who review.** Maintainers review every PR within REVIEW_TIME. Look for [`good first issue`](https://github.com/OWNER/REPO/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22+no%3Aassignee) and [`help wanted`](https://github.com/OWNER/REPO/issues?q=is%3Aissue+is%3Aopen+label%3A%22help+wanted%22+no%3Aassignee).
```

## Your first PR in 15 minutes

Only if the steps really take 15 minutes. Best with a keyless demo mode.

````markdown
### Your first PR in 15 minutes

No accounts or API keys needed: demo mode runs on built-in sample data.

```bash
git clone https://github.com/OWNER/REPO.git
cd REPO
INSTALL
RUN_DEMO        # http://localhost:3000
```

Then pick something small. These are great first changes:

| Area | Where | Example |
|---|---|---|
| Copy and tips | `src/lib/tips.ts` | Write funnier tips for a page |
| Translations | `messages/*.json` | Add a language, or fill in missing strings |
| Docs | `docs/` | Answer a question people keep asking |
| Tests | `test/` | Cover an untested helper |
````

Every path in the table must exist. Prefer files where a small change is visible.

## How to contribute

```markdown
### How to contribute

1. Find an [open issue](https://github.com/OWNER/REPO/issues?q=is%3Aissue+is%3Aopen+no%3Aassignee) and comment `/assign`.
2. Fork, branch from `main`, make your change.
3. Run `CHECK_COMMAND` and open a PR that says `Closes #<issue>`.

**[CONTRIBUTING.md](./CONTRIBUTING.md)** has setup, style and what reviewers look for. Questions are welcome in [Discussions](https://github.com/OWNER/REPO/discussions).
```

## Bigger ideas

For experienced contributors who want something meaty:

```markdown
**Looking for something bigger?** Open an issue to claim one of these and discuss the approach first:

| Idea | Difficulty |
|---|---|
| IDEA | Intermediate |
| IDEA | Advanced |
```

## Program note

While in a program, one line near "How to contribute", removed when it ends:

```markdown
> **PROGRAM YEAR:** PROJECT is part of [PROGRAM](URL). Register there before opening PRs, and see [CONTRIBUTING.md](./CONTRIBUTING.md#program) for how points and labels work.
```

## Contributors wall

```markdown
## Contributors

Thanks to everyone who has shipped to PROJECT.

<a href="https://github.com/OWNER/REPO/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=OWNER/REPO" alt="PROJECT contributors" />
</a>
```

contrib.rocks shows code contributors. To credit docs, design, translation and triage too, use [all-contributors](https://allcontributors.org).

## Star history

```markdown
## Star history

<a href="https://star-history.com/#OWNER/REPO&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=OWNER/REPO&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=OWNER/REPO&type=Date" />
    <img alt="Star history" src="https://api.star-history.com/svg?repos=OWNER/REPO&type=Date" width="600" />
  </picture>
</a>
```

## Supporting the project

```markdown
Not ready to contribute code? **[Star the repository](https://github.com/OWNER/REPO/stargazers)**. It's free and helps other developers find PROJECT.
```

One line, at the end. Never a condition for anything.
