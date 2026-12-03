# Review playbook

## The merge bar

Merge what makes the project better for its users: fixes real bugs, visibly improves the experience, adds tests that protect real behaviour, or is a listed issue done properly. Close kindly what doesn't: marginal features, code churn with no user benefit, UI that duplicates what exists, work that needs many rounds to reach quality.

Set this bar before a program flood, not in the middle of one. Merging everything that passes CI bloats the product, adds maintenance and running cost, and lowers the bar for the next PR.

A PR that properly solves an issue the maintainers opened is wanted. Weak execution of a listed issue can still be closed rather than iterated forever.

## Reading code you'll own

| PR type | Check |
|---|---|
| Tests | Read the test bodies, not the names. Reject tests that only assert mocks were called. For auth, data deletion, money or scoring: break the code under test (drop a check, flip a branch), run the test, confirm it fails, restore. Say in the review what you broke |
| App code | Trace every changed path: who calls the changed function (a new `throw` can turn a graceful fallback into a 500), error paths, cache keys and lifetimes, user scoping, server vs client state |
| Refactors | Hunt for hidden behaviour changes: defaults that moved, strings tests find by name, user settings silently overridden |
| UI | Never approve from the diff. Render it, or use the PR's screenshots or visual-regression artifacts. Desktop and ~390px mobile, light and dark, keyboard focus, empty/loading/error states. Must match the design system |
| Translations | Key and placeholder parity across locales; skim the wording in languages you can read |
| Dependencies | Minor/patch with green CI: fine. Majors: read the changelog |
| Anything in `.github/` | Read every line. Workflows run with repo permissions |

## Slop and point-farming signals

Close with one sentence when you see:

- Empty or near-empty diffs, or a diff that doesn't match the title
- The same diff under different titles from one or more accounts
- "Security fixes" for problems that don't exist, often with confident CVE-style language
- Emoji or non-English comments pasted into code, `// Added by AI` style markers
- Byte-order marks, mangled indentation or line endings across whole files
- Typos in commands that show it was never run (`ppnpm`, `npm run tset`)
- Unused new modules with no caller ("added a utility") on self-filed issues
- A burst of PRs from one account in hours, each touching unrelated areas
- Whitespace-only or rename-only changes during a points program

Template: "Thanks for the effort here. This doesn't fit what the project needs right now, so I'm closing it. If you'd like to contribute, [these issues](link) are open and well scoped."

## Duplicates and claims

- The earlier complete PR wins, even if a later author got assigned afterwards. Say so in CONTRIBUTING so the rule is known before it's applied.
- If a PR solves an issue assigned to someone else, ask both on the issue; don't silently pick one.
- Translation or theme PRs that touch the same shared block will conflict in sequence: merge one, ask the next to merge the default branch.

## Waiting and nudging

| Situation | Action |
|---|---|
| Waiting on you | It goes first. Answer within your promised time even if only "I'll review Friday" |
| Changes requested, no reply in 5 days | One nudge with the exact action ("merge main and re-run `pnpm test`") |
| Nudged, silent 14 days | Close: "Closing for now since it's quiet. Reopen any time." |
| CI red because of main | Fix main first, then update the branches. Don't ask contributors to fix your breakage |
| First-timer CI held | Approve after reading the diff. Tell them it's not their fault it was waiting |

Time-dependent tests on main ("today's prompt", dates, random data) can turn every PR red at once. When many unrelated PRs fail together, look at main first.

## Saved replies

Keep these as GitHub saved replies so the hundredth answer is as kind as the first:

- **Please link the issue:** "Thanks! Could you add `Closes #<issue>` to the description? If there's no issue yet, open one first so we can agree on the approach."
- **Assigned elsewhere:** "Heads up: #N is assigned to @x. Please check with them on the issue before going further, so nobody's work is wasted."
- **Merge main:** "This conflicts with a change that just landed. Could you merge `main` into your branch and push? Then I'll take another look."
- **Screenshots:** "Could you add before/after screenshots (desktop and mobile)? It makes UI review much faster."
- **Not right now:** "Thanks for this. It works, but it isn't something the project needs right now, so I'm closing it. [These issues](link) would be a great next pick."
- **Quality:** "Thanks for the effort. This needs more work than we can iterate on in review (X, Y). I'm closing it, and you're welcome to try another issue."

## After merging

- If the project deploys manually, batch merges and tell the maintainer what needs deploying.
- Check program webhook deliveries for merged program PRs.
- Note anything new and non-obvious (a recurring contributor mistake, a flaky test) for next time.
