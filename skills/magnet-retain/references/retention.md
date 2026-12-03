# Retention, in practice

## Why people leave after one PR

| Reason | Fix |
|---|---|
| They waited days for a review and moved on | Review rhythm (`magnet-review`); answer within the promised time even if only to schedule |
| Nobody noticed their work | Shoutouts, contributors wall, release notes |
| There was nothing obvious to do next | Merged-thanks bot links `help wanted`; personal invitations |
| The next issue was too big a jump | Keep intermediate issues between beginner and advanced |
| They only came for program points | Accept it; aim to convert the best 5–10% |

## Recognition that works

**Monthly shoutout.** The `magnet-shoutout.yml` workflow opens an issue on the 1st with last month's merged outside contributors, first-timers marked 🌱, and a draft post. Edit, swap GitHub handles for LinkedIn/X handles where people have them (check their GitHub profile's social links first), add an image if you can, post, close the issue.

Rules that keep shoutouts credible:
- Celebrate, don't just list: say what each person did. Real avatars, real numbers.
- Fair picks only: never feature maintainers, their friends, bots or deleted accounts; crowns and "#1" only for a real #1.
- Match what people can verify: if you show counts or ranks, they must match what GitHub shows at posting time.
- Look up handles from the person's own profile links, never guess.

**Contributors wall.** contrib.rocks for code; all-contributors for everyone (docs, design, translation, triage, reviews).

**Release notes.** GitHub's "Generate release notes" adds a "New contributors" section. Keep it.

**Milestones.** "100 contributors", "1,000 merged PRs": a post, a README stats update, a thank-you issue. They double as launch moments (`magnet-launch`).

**Profile value.** Contributors put the project on their résumé. Give them something linkable: a contributors page, a badge, a mention in a release. Paid internships or referrals for the best contributors are powerful, but only if they're real.

## The contributor ladder

A short, public path. Example:

| Step | How you get there | What you can do |
|---|---|---|
| Contributor | One merged PR | Claim issues, join discussions |
| Regular | 5+ merged PRs over 2+ months | Claim `help wanted` and advanced issues, propose features |
| Triager | Invited after helpful issue and review comments | Label, close duplicates, reproduce bugs (GitHub "Triage" role) |
| Reviewer | Invited after consistent good reviews | Approve PRs in an area (CODEOWNERS entry) |
| Maintainer | Invited by maintainers | Merge, release, set direction |

Write it down, then actually invite people. The first invitation is what makes the ladder real.

## Seasons and reasons to return

- **Monthly seasons**: a theme (accessibility month, docs month, performance month) with a pinned issue and a shoutout at the end.
- **Personal invitations**: "Your last PR was great. Want to take #123? It's in the same area." converts better than any bot.
- **Office hours**: a recurring 30-minute call or Discord stage for questions, if the maintainers can keep it.
- **Roadmap visibility**: a public roadmap or project board shows where the project is going and where help matters.

## After a program ends

The usual pattern is a wave during the program and near silence after it. The gap isn't inevitable:

1. Chain the next program (`magnet-programs`): SSoC ran June–August, Hacktoberfest topic in October.
2. Post the thank-you within a week, with names.
3. Invite the top participants personally to stay, with a specific issue and a role on the ladder.
4. Keep the backlog stocked so returning people find something.
5. Remove the program's labels and automation so the repo doesn't look like an expired event.
