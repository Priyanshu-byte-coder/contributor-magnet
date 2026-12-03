# Launch and discovery

## GitHub surface checklist

- [ ] Description: what it does, for whom, in one line
- [ ] 5–15 topics (language, framework, domain, audience)
- [ ] Homepage URL
- [ ] Social preview image, 1280×640
- [ ] README opens with a visual (screenshot, GIF or short video) within the first screen
- [ ] Releases with notes (GitHub shows them on the repo page; "New contributors" is credited automatically)
- [ ] `good first issue` and `help wanted` on real, open, unassigned issues
- [ ] Discussions on, with a pinned "Start here" post
- [ ] `FUNDING.yml` if you accept sponsorship
- [ ] Pinned on the maintainer's profile

## Listings for contributors

| Listing | How | Requirements |
|---|---|---|
| [goodfirstissue.dev](https://goodfirstissue.dev/) | PR to its repo | 3+ open beginner issues, 10+ contributors, README with setup, CONTRIBUTING, recent activity, OSI license |
| [Up For Grabs](https://up-for-grabs.net/) | PR adding a YAML file naming your newcomer label | Maintainers ready to mentor |
| [CodeTriage](https://www.codetriage.com/) | Add the repo | None; subscribers get one of your issues daily |
| [awesome-for-beginners](https://github.com/MunGell/awesome-for-beginners) | PR | Beginner label in use, active |
| [For Good First Issue](https://forgoodfirstissue.github.com/) | PR | Social impact or digital public good |
| [First Timers Only](https://www.firsttimersonly.com/) | Use the `first-timers-only` label | Truly tiny issues reserved for a first PR |
| Ecosystem awesome-lists | PR to `awesome-<language/framework/domain>` | Follow each list's rules |

## Where to post

| Channel | Works for | Notes |
|---|---|---|
| Show HN | Dev tools, novel ideas | Plain title "Show HN: X – one line". Post a first comment with the story and what you want feedback on. Be there for hours to answer |
| Reddit | Niche communities: r/opensource, r/programming (strict), r/webdev, r/selfhosted, r/<language> | Read each sub's rules; many ban self-promotion except in threads. Write as a person, not a brand |
| dev.to / Hashnode | Tutorials and build stories | "How we got 300 contributors" style posts travel; tag `opensource`, `beginners`, `hacktoberfest` |
| Product Hunt | Products with a UI | Needs a launch day plan, visuals, and people ready to comment |
| LinkedIn | Students, early-career devs, recruiters (huge for India-based programs) | Visual cards, celebrate contributors by name, link the repo. |
| X / Bluesky / Mastodon | Dev communities | A short thread with a GIF; tag tools you build on |
| Discord / Slack communities | The ecosystem you're in | Use their showcase channels |
| Newsletters | Ecosystem newsletters (JavaScript Weekly, Python Weekly, Console.dev, …) | Submit through their forms |

## Post templates

Adapt the voice; never paste these unedited.

**Show HN**
```text
Show HN: PROJECT – ONE_LINE

FIRST_COMMENT:
I built PROJECT because PROBLEM. It does X, Y and Z. [demo link]

How it works: TWO_OR_THREE_SENTENCES.

It's open source (LICENSE) and I'd love feedback on WHAT. If you want to contribute, there are good first issues here: LINK
```

**Reddit / dev.to**
```text
Title: I built PROJECT to SOLVE_PROBLEM (open source)

What it is, in two sentences. [GIF or screenshot]

Why I built it, in a short paragraph that's honest about what's rough.

What's next, and where help is welcome: LINK to good first issues.
```

**LinkedIn (contributor-facing)**
```text
PROJECT is open source, and this month NUMBER developers shipped to it, NUMBER of them for the first time.

Thank you @A, @B, @C. Every one of these PRs is live for real users.

Want to make your first open source contribution? We keep beginner-friendly issues ready, with mentors who review fast: LINK
```

## Maintainer perks and funding

Apply when the project has a little traction (most programs look at stars, contributors or activity). Full lists with links: `magnet-programs/references/programs.md` sections 6 and 7, and [awesome-oss-perks](https://github.com/Aniket-508/awesome-oss-perks).

Most useful early on:
- **AI tools**: Claude for Open Source (one path: 20+ external contributors with merged PRs in 12 months), Codex for Open Source, GitHub Copilot Pro for maintainers, CodeRabbit.
- **Hosting**: Vercel Open Source Program, Netlify Open Source, Cloudflare Project Alexandria, DigitalOcean (credits tiered by stars).
- **Monitoring**: Sentry for Open Source.
- **Funding**: GitHub Sponsors, Open Collective, GitHub Secure Open Source Fund, NLnet, FLOSS/fund.

Applications go faster with a ready fact sheet: one-line description, live URL, repo URL, license, stars, contributors, merged PRs, monthly active users if known, who maintains it, and what the credits will be used for.

## Stars: what's fine and what isn't

Fine: a star ask after a merge, a line at the end of the README, asking people who already use it.
Not fine: requiring stars for PRs to count, star-for-star swaps, bought stars, bots. GitHub detects and removes fake stars, and programs and perk reviewers check star history for spikes.
