# Writing issues people can actually pick up

## Anatomy

A stranger should be able to start within 10 minutes of reading it.

```markdown
**What and why**
The CLI prints nothing when the network is down, so people think it hung.
Print a short error with the reason and exit with code 1.

**Where to start**
- `src/index.js`: the `fetch(...)` call has no `.catch`
- `test/cli.test.js`: has a helper for running the CLI with a fake fetch

**Done when**
- [ ] Network failures print `Could not reach tinyurl.com: <reason>`
- [ ] Exit code is 1
- [ ] A test covers it (it fails without the fix)

**Hints**
`node --test` runs the tests. Similar error handling: `src/config.js` line 40.
```

Title: imperative, specific, under 70 characters. "Show an error when the network is down", not "Bug in index.js" or "[FEAT]: Improve error handling".

Labels: one level, the type, `good first issue` for beginner, `help wanted` for intermediate and advanced.

## Levels

| Level | Size of change | Context needed | Examples |
|---|---|---|---|
| beginner | Under ~50 lines, 1–2 files | Read one file | Copy and docs fixes, one missing translation file, an error message, a small UI fix with a screenshot of the target, a test for a pure function |
| intermediate | 50–300 lines, a few files | Understand one feature | A bug fix that needs debugging, a small feature behind an existing pattern, tests for a module with mocks, a11y fixes across a page |
| advanced | 300+ lines or architecture | Understand several systems | New subsystems, refactors of large files, performance work, migrations. Ask for an approach comment before code |

Program points usually follow levels (WOCS paid 2/5/11, GSSoC similar), so contributors will push for higher levels. Set the level by the work, not by how hard the title sounds.

## Where good issues come from

| Source | Becomes | Level |
|---|---|---|
| TODO / FIXME in code | The fix, with the comment's location | beginner–intermediate |
| Missing translation keys | "Translate X into <language>" per page or component | beginner |
| Untested pure functions | Tests with named cases ("handles empty input") | beginner |
| Untested modules with I/O | Tests with real behaviour checks, not mock calls | intermediate |
| Docs that don't match the code | Update the section; link the code that's the truth | beginner |
| Error states that show nothing | Message plus test | beginner–intermediate |
| Hard-coded values that should be tokens/config | Replace in one component per issue | beginner |
| Accessibility gaps | Labels, focus order, contrast on one page per issue | beginner–intermediate |
| Files over ~800 lines | A split plan, agreed first | advanced |
| Performance hot spots you've measured | The fix plus the measurement | advanced |
| Bug reports confirmed by a maintainer | The fix, with repro steps | any |

## Lessons from filing issues in bulk

- **Group by place, not by type.** "Translate the settings page" beats 12 issues of "translate string X". One person, one coherent PR, one review.
- **Shared files cause collisions.** Five translation issues that all edit the same `navigation` block produce five conflicting PRs. Either merge them into one issue or say in each issue which file is shared and to merge `main` first.
- **Tests asserting nothing.** Forty "add tests for X" issues brought tests that mocked everything and asserted that mocks were called. If you file test issues, write the cases that must be checked into the issue, and review by breaking the code and watching the test fail.
- **Verify scans.** A page audit claimed missing `<h1>` tags that were in a shared component. Every scan lead needs a human (or agent) look.
- **No crawlable-page features from contributors without a cost check.** Issues that added public pages for every country or language multiplied pages that scrapers crawled and pushed hosting over its free limits.
- **Earlier PR wins.** When two people solve the same issue, the earlier complete PR is kept; say so in CONTRIBUTING so nobody feels cheated.

## Issue batch JSON

```json
[
  {
    "title": "Show an error when the network is down",
    "body": "**What and why**\n...\n\n**Where to start**\n- `src/index.js` ...\n\n**Done when**\n- [ ] ...",
    "labels": ["good first issue", "level: beginner", "type: bug"]
  }
]
```

`file-issues.mjs` refuses bodies under 200 characters or without a file/code reference, and labels that don't exist yet.
