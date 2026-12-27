# The bots in detail

Every bot is a single YAML file using `actions/github-script`. Config lives in the step's `env:` block. They need only the default `GITHUB_TOKEN`; each file declares the narrowest `permissions:` it needs.

## Security model

- **`pull_request_target`** (welcome, merged-thanks, pr-labels, pr-hygiene, program) runs the workflow from the default branch with a write token, even for fork PRs. That's what lets it comment and label. It's safe because these workflows never check out or run PR code. Never add `actions/checkout` to them.
- **GitHub's default block.** Since 2 December 2026 public repos block `pull_request_target` unless an Actions policy allows it; the runs fail with `startup_failure` and no jobs. `scripts/policy.mjs` creates a repo policy scoped to the magnet files that use it, allowing exactly the events those files declare (the event rule is an allowlist for the files it targets). Your other workflows keep GitHub's defaults.
- **No `${{ }}` inside scripts.** Issue titles, comment bodies and branch names are attacker-controlled. They're read through `context.payload` as data, never pasted into the script source. The repo's tests enforce this.
- **Maintainer-only decisions** (issue level, program points) are trusted only when `author_association` is OWNER, MEMBER or COLLABORATOR.

## Translating bot replies

Edit the matching key in the workflow step's `env:` block. Each override replaces a whole comment. Leave a key blank to keep its English default. For example, in `magnet-claim.yml`:

```yaml
env:
  MSG_ASSIGNED: "¡Hola @{login}! Tienes {days} días para abrir un PR que incluya `Closes #{number}`."
  MSG_TAKEN: "Este asunto ya está asignado a {assignees}."
```

All four workflows support `{login}` (without @), `{owner}`, `{repo}` and `{number}` (without #). Unknown placeholders stay unchanged.

Claim replies also accept `{days}` and `{limit}`. Some replies have extra fields:

| Key | Extra fields |
| --- | --- |
| `MSG_ASSIGNED`, `MSG_ALREADY_ASSIGNED`, `MSG_UNASSIGNED`, `MSG_FIRST_TIMERS_ONLY` | None |
| `MSG_BLOCKED` | `{blocked}` (blocking label) |
| `MSG_ONLY_LABELS` | `{labels}` (allowed labels) |
| `MSG_TAKEN` | `{assignees}` (comma-separated @mentions) |
| `MSG_LIMIT` | `{count}` (open issues) and `{refs}` (issue references) |

In `magnet-welcome.yml`, set `MSG_WELCOME_ISSUE` and `MSG_WELCOME_PR` independently. Both accept `{review_time}` (the configured `REVIEW_TIME`), `{contributing}` (guide URL), `{gfi}` (unassigned good first issues URL) and `{questions}` (questions URL, possibly empty). If the result is blank, the bot uses the default welcome. Translate `REVIEW_TIME` too if you use it. Custom messages include only the text you supply, even when `STAR_ASK` is enabled.

```yaml
env:
  REVIEW_TIME: "48 horas"
  MSG_WELCOME_PR: |
    ¡Gracias por tu primer PR, @{login}!
    Lo revisaremos en un plazo de {review_time}. Consulta la [guía]({contributing}).
```

In `magnet-unassign-idle.yml`, use `{days}` for the configured inactivity limit. Reminders also have `{remaining}`, the days left rounded up. The bot adds its hidden reminder marker automatically so it can skip repeat reminders.

```yaml
env:
  MSG_REMINDER: "Hola @{login}, quedan {remaining} días para actualizar #{number}."
  MSG_UNASSIGNED_IDLE: "@{login}, hemos liberado #{number} tras {days} días sin actividad."
```

In `magnet-merged-thanks.yml`, set `MSG_THANKS_FIRST` for a first merge and `MSG_THANKS` for later merges. Both support `{count}` (merged PRs), `{gfi}` (unassigned good first issues URL) and `{hw}` (unassigned help wanted issues URL). A custom first-merge message replaces the entire comment, including the optional star request.

```yaml
env:
  MSG_THANKS_FIRST: "¡Gracias por tu primer PR, @{login}! [Más ideas]({gfi})"
  MSG_THANKS: "¡Gracias @{login}! Ya llevas {count} PRs en {repo}. [Ayuda solicitada]({hw})"
```

## claim

**Lesson:** claim bots that match exact phrases ("assign me") miss most real requests ("I'd love to work on this feature", "can this be assigned to me?"), so contributors wait and maintainers assign by hand. The patterns are now broad, and quoted lines are ignored so a reply quoting "/assign" doesn't trigger it.

**Lesson:** without a cap, single contributors grab dozens of issues during a program and open PRs for none of them. The cap (default 5) and `/unassign` fixed it. Maintainers are exempt.

- Reads the live issue, not the webhook snapshot, and runs one job per issue at a time (`concurrency`), so two quick claims can't both win.
- `BLOCK_LABELS`: issues that aren't open for claiming (`maintainer only`, `blocked`, `needs triage`).
- `ONLY_LABELS`: optionally allow claims only on `good first issue` / `help wanted`.
- `first-timers-only`: only people with no merged PR in the repo can claim.
- `ASSIGNED_LABEL`: optional status label. The other bots don't depend on it.

## unassign-idle

**Lesson:** unassign bots that find issues through a `status:assigned` label never see issues assigned by hand without the label, and those can sit idle for months. This version reads assignment events directly.

- Clock starts at the latest `assigned` event for that person; their own comments after it reset the clock.
- A linked open or merged PR by the assignee (timeline cross-reference) means "leave them alone".
- Collaborators with write access are never unassigned.
- `DRY_RUN: "true"` logs what would happen. Use it for the first run on a repo with an old backlog, and post a short note before a mass release ("we're freeing issues idle for 30+ days").

## welcome

First issue and first PR are detected per kind (first PR after earlier issues still gets the PR welcome). The PR message mentions that first-time contributors' CI runs may wait for approval, because GitHub holds Actions for new contributors and the "waiting" state confuses people.

Keep `REVIEW_TIME` honest. A promise of 48 hours that becomes two weeks is worse than no promise.

## merged-thanks

**Lesson:** "star the repo before your PR counts" checks add friction and confuse contributors whose PRs go red for a reason unrelated to their code. Asking once, after a merge, when the person is happiest with the project, works without the resentment. The bot skips the ask if they've already starred.

## stale

Issues: 60 days to stale, 14 to close, exempting `good first issue`, `help wanted`, `first-timers-only`, `pinned`, `security` and assigned issues.

PRs: `only-pr-labels: waiting on author`. A PR waiting on a maintainer's review is never auto-closed. Apply `waiting on author` when you request changes (the review skill does).

## duplicates

Compares title words (stemmed, stopwords removed, Dice coefficient ≥ 0.6) against open issues and issues closed in the last 90 days. It comments and labels `possible duplicate`, and never closes. Auto-closing on title similarity produces false positives, and closing a real report by mistake costs more than a duplicate.

## pr-labels

- `type:` from conventional-commit prefixes in the title (`feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `ci`, `chore`, `style`/`ui`), plus `type: docs` when only docs changed.
- `area:` from the `AREAS` JSON of label → comma-separated globs (`**` crosses folders, `*` doesn't).
- `size:` XS/S/M/L/XL by lines changed, kept to one label as the PR grows.
- `first-time contributor` from GitHub's author association.

## pr-hygiene

Two comments at most per PR, each once: "please link the issue" and "that issue is assigned to someone else". The second prevents duplicate-PR clusters: several people solving the same issue, one of them assigned, the others hurt when their PR is closed.

## issue-level

The Task form has a required Difficulty dropdown. When a maintainer opens a task, this adds `level: <x>`, and beginner tasks also get `good first issue`. That's what makes issue writing fast enough to keep the backlog full.

## shoutout

Opens an issue on the 1st with last month's merged outside contributors, first-timers marked 🌱, and a draft post. The maintainer edits and posts it. Public praise by name is the cheapest retention tool there is. See `magnet-retain`.

Uses the search API (30 requests/minute) with pauses, so a month with 50 contributors takes about two minutes.

## program

One file per program. It:
- mirrors your difficulty labels to the program's level labels on issues, so contributors see what each issue is worth;
- treats a PR as a program PR only if the author ticked the program checkbox in the PR template, or a maintainer added the program label (not every contributor is in the program, and labelling everyone's PRs confuses the ones who aren't);
- copies the level from the linked issue, posts one comment on how points work, and sets a commit status that stays red until there's exactly one level label;
- adds labels one at a time with a gap (`LABEL_GAP_MS`), because program webhook servers have dropped events that arrived together;
- switches itself off after `END`.

When the program ends, delete the file and the program labels, and remove the checkbox from the PR template. Dead program automation confuses the next wave.
