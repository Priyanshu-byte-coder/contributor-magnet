# How the Contributor-Readiness score works

100 points in 7 categories. Checks that need GitHub data (labels, issues, response times) are skipped in offline mode, and the score is scaled to the points that were measured, marked **partial**.

Grades: 90+ **Magnet**, 75+ **Ready**, 50+ **Getting there**, below 50 **Quiet**.

## First impression (15)

A visitor decides in seconds whether a repo is alive and worth their time.

| Check | Points | Full marks when | Why |
|---|---|---|---|
| readme | 3 | README is 1,500+ characters (1 point if shorter) | Short READMEs read as abandoned or toy projects |
| license | 3 | LICENSE file or a detected SPDX license | No license means legally nobody can contribute; every program requires one |
| description-topics | 3 | Description set (1) and 3+ topics (2) | Topics drive GitHub search, Explore and program discovery (the `hacktoberfest` topic alone is on ~147k repos) |
| readme-contributing | 3 | A "Contributing" heading (2) and a link to CONTRIBUTING or good first issues (1) | Visitors who want to help look for this section first |
| visual | 3 | An image or video in the README (2) and a homepage or live demo link (1) | People contribute to things they can see working |

## Contributor docs (20)

| Check | Points | Full marks when | Why |
|---|---|---|---|
| contributing | 5 | CONTRIBUTING exists (3), is 1,500+ characters and has a code block (2) | The guide is where "I want to help" turns into a setup |
| code-of-conduct | 3 | CODE_OF_CONDUCT present (also counts when inherited from the org's `.github` repo) | Programs (GSSoC, GSoC, Outreachy) expect it; it gives you a basis to act on abuse |
| security | 2 | SECURITY.md present | Keeps exploits out of public issues |
| issue-forms | 4 | 2+ YAML issue forms (2 points for markdown templates) | Forms with required fields stop "it doesn't work" issues |
| issue-config | 2 | `config.yml` disables blank issues or adds contact links | Routes questions to Discussions and security reports to private advisories |
| pr-template | 2 | A pull request template | Gets "Closes #", testing steps and screenshots without asking |
| ai-policy | 2 | CONTRIBUTING states an AI policy | In 2026 most low-effort PR floods are AI-generated; a clear policy lets you close them without a debate |

## Time to first PR (15)

| Check | Points | Full marks when | Why |
|---|---|---|---|
| quickstart | 4 | A fenced block with clone, install or run commands in README or CONTRIBUTING | Copy-paste setup is the single biggest drop-off point |
| ci | 3 | A workflow on `pull_request` with jobs | Contributors get feedback without waiting for you |
| env-example | 3 | `.env.example` (or no environment setup needed at all) | Missing env vars are the #1 setup question |
| devcontainer | 3 | `.devcontainer/devcontainer.json` or Gitpod config | One click to a working environment, including on a Chromebook |
| demo-mode | 2 | A keyless/sample-data mode (`dev:demo` script or docs) | A `dev:demo` mode on sample data lets UI contributors skip database, OAuth and API-key setup entirely |

## Issue supply (20)

| Check | Points | Full marks when | Why |
|---|---|---|---|
| gfi-count | 6 | 8+ open `good first issue` (5→5, 3→4, 1→2) | No beginner issues, no beginners. goodfirstissue.dev requires 3+ |
| gfi-free | 4 | 60%+ of them unassigned (30%+ → 2) | Without idle-claim expiry, most beginner issues end up held by people who've gone quiet |
| help-wanted | 2 | 3+ open `help wanted` | Where returning contributors go next |
| label-names | 2 | Exact names `good first issue` and `help wanted`, no look-alikes | GitHub's `/contribute` page and recommendations read only the exact names |
| difficulty | 3 | 3+ difficulty-style labels | Programs map points to levels; contributors pick by level |
| gfi-quality | 3 | 70%+ of beginner issues are 300+ characters and name a file or have a checklist | "Fix the navbar" makes a newcomer ask five questions before starting |

## Responsiveness (15)

Measured on the last 30 issues and PRs opened by people outside the team in the past 180 days (8 without a token).

| Check | Points | Full marks when | Why |
|---|---|---|---|
| first-response | 8 | Median time to first maintainer comment, review or close ≤ 24h (≤3 days → 6, ≤7 days → 3) | The strongest predictor of whether a first-timer returns. Unanswered items count with their wait so far |
| merge-time | 4 | Median open→merge for outside PRs ≤ 3 days (≤7 → 3, ≤14 → 2) | Slow merges mean stale branches, conflicts and lost interest |
| stale-prs | 3 | ≤10% of open human PRs idle 30+ days | A wall of rotting PRs tells newcomers theirs will rot too |

With fewer than 3 samples, first-response gives 4 and merge-time gives 2 (not enough data to judge either way).

## Automation (10)

Detected by reading `.github/workflows/*.yml`.

| Check | Points | Full marks when |
|---|---|---|
| claim-bot | 3 | A workflow on `issue_comment` that assigns people |
| auto-unassign | 2 | A scheduled workflow that removes assignees |
| welcome | 2 | A first-interaction or welcome workflow |
| auto-label | 2 | `actions/labeler` or a PR workflow that adds labels |
| stale | 1 | `actions/stale` |

## Recognition (5)

| Check | Points | Full marks when | Why |
|---|---|---|---|
| contributors-wall | 2 | contrib.rocks, all-contributors or similar in the README | Being seen is the main reward most contributors get |
| community | 1 | Discussions on, or a Discord/Slack/Matrix link | Somewhere to ask that isn't an issue |
| governance | 1 | `GOVERNANCE.md`, or a CONTRIBUTING section on becoming a maintainer | A written path from contributor to maintainer helps retention |
| funding | 1 | `.github/FUNDING.yml` | Sponsors and OSS perk programs look for it |
