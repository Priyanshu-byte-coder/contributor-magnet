# Running a program well

Before, during and after a program.

## Picking

| You have | Good fit |
|---|---|
| A public repo, one maintainer, a few hours a week | One medium open-call program (SWoC, SSoC, KWoC, NSoC) with a tight claim cap |
| Two or more active maintainers or mentors | GSSoC, or two medium programs that don't overlap |
| Budget or a sponsor for a stipend | Outreachy (≈$7k per intern), ESoC (€4,800 per 3 months), or hire directly |
| A foundation home (CNCF, LF, KDE, Django…) | That foundation's mentorship (LFX, Season of KDE, Djangonaut Space) |
| A digital public good | C4GT DMP |
| Want GSoC but are one repo | A GSoC umbrella org that covers your area, as a sub-project |

## Applying as a project

Programs pick projects that will be good for their participants. Show that, concretely:

- **What it is**, in one sentence a student understands.
- **Stack**, and what a contributor will learn.
- **Ready issues**: "25 open issues, 12 beginner, each with files and acceptance criteria" (link the query).
- **Setup time**: "first PR in 15 minutes with demo mode, no keys".
- **Mentors** and review time you can commit to.
- **Track record**, if any: contributors so far, merged PRs, how fast you review.
- **Live link and screenshots.**

Keep it under the word limit with room to spare. Never invent numbers.

## Two weeks before the start

- [ ] 2–3× more open issues than you expect to merge in the first two weeks, across levels (`magnet-issues`)
- [ ] Every issue has the program's level mapped from your difficulty label
- [ ] Claim bot with a lower cap for the program (2–3), idle-claim bot at 7 days (`magnet-bots`)
- [ ] Program tracker workflow installed and tested: `install.mjs --program <label> --program-name "<name>" --program-url <url> --end <date> --points <a,b,c>`
- [ ] Program webhook (if the program uses one) added and its test delivery is green
- [ ] PR template checkbox uncommented: `- [ ] I am taking part in <program name>`
- [ ] CONTRIBUTING section: how to register, how points work, the ground rules below
- [ ] README note with the program link
- [ ] Mentors added as collaborators (triage or write) and briefed on the merge bar
- [ ] A saved reply set for the common answers (see `magnet-review`)
- [ ] A Discussions category or channel for program questions, so they stay out of issues

## Ground rules to publish

- Get assigned before you start; at most N issues at a time; 7 days to open a PR.
- One issue per PR, linked with `Closes #`.
- Only merged PRs count. Filler PRs (whitespace, renaming, splitting one change into many) are closed.
- Program and points questions go to the program's channel; project questions go to Discussions.
- The maintainers set the final level by the work actually done.

## During

- **First 48 hours are the flood.** Expect claims on everything. The cap and the idle bot do most of the work; don't hand-assign.
- **Review daily in batches** with the PR queue (`magnet-review`). The longest-waiting first-timer goes first.
- **Duplicate PRs:** the earlier complete PR wins. Close the others kindly with a link and a suggestion of another issue.
- **Watch for slop.** Program points attract AI-generated PRs: empty diffs, identical diffs under different titles, fake security fixes, emoji comments in code. Close with one sentence; don't debate.
- **Keep the backlog topped up** weekly. When open beginner issues drop below ~10, file more.
- **Hoarding:** if someone holds many issues with no PRs, release all but the earliest few with a short note.
- **Labels before merge.** Program points are read from labels at merge time. Check the program label and exactly one level label are on the PR first. If a webhook delivery failed, redeliver it from the repo's webhook settings.
- **Conduct.** Programs bring big crowds and occasional conflict between participants. Act under your code of conduct on what happens in your spaces; for things that happened elsewhere, monitor and don't take sides.

## After: avoid the cliff

The typical shape: a wave during the program, a fast drop the month it ends, and near silence until the next one. Plan the end before the start:

1. **Chain the next program** so there's at most a month's gap (see the year-round chain in `programs.md`).
2. **Thank people publicly** within a week: a shoutout post with names and avatars (`magnet-retain`).
3. **Offer the next step** to the best participants: `help wanted` issues, triage rights, a "maintainer track" (`magnet-retain`).
4. **Clean up**: delete the program workflow and labels, remove the PR-template checkbox and README note, close or relabel program-only issues. Dead program automation confuses the next wave.
5. **Write down the numbers** (contributors, merged PRs, first-timers, what broke) for the next application.
