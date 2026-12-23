# Open source programs, from the maintainer's side

Every list of open source programs online is written for contributors: "where can I apply?". This one answers the maintainer's question: **which programs can my project join, how, and when?**

Researched 2026-12-03. Dates move every season. Before acting on any row, open the official link and confirm the current window. Rows marked *(verify)* had no confirmed current-season date at research time.

## Registration calendar

Import or subscribe to [programs.ics](https://raw.githubusercontent.com/Priyanshu-byte-coder/contributor-magnet/main/skills/magnet-programs/references/programs.ics) for the registration windows with explicit start and end dates below. The dates are copied from the research above, not predictions for future seasons. Approximate, unconfirmed, or open-ended windows remain in the tables only.

When updating a dated registration window, edit [programs.json](programs.json), update its research date, and run `node skills/magnet-programs/scripts/calendar.mjs` from the repository root to regenerate the calendar and corresponding table cells. Always check the program's official page before updating dates. The calendar treats the closing date as inclusive.

## How to read this

| Column | Meaning |
|---|---|
| **Join as** | How a project gets in: *open call* (any public repo can apply), *topic* (opt in by repo topic or label), *org* (an organization applies, often with funding), *foundation* (only projects under that foundation), *listing* (a site you add your repo to) |
| **Size** | Rough contributor pull: XL (10k+ participants), L (1k–10k), M (hundreds), S (tens) |
| **Paid** | Whether contributors get a stipend. Paid programs bring fewer, stronger contributors; free ones bring volume |

---

## 1. Open-call contribution programs (any public repo can apply)

These bring the biggest waves of new contributors. They give points per merged PR by difficulty label, run a leaderboard, and send waves of first-timers.

### Large

| Program | Region | Join as | Project window | Coding window | Paid | Size | Notes |
|---|---|---|---|---|---|---|---|
| [GirlScript Summer of Code (GSSoC)](https://gssoc.girlscript.org/) | India, open worldwide | open call | Project Admin applications opened 24 Mar 2026; selections late Mar to early Apr | 15 May – 15 Aug 2026 | No (certificates, swag, points) | XL (50k+ participants) | 2026 added an "Agents for India" AI track beside the open source track. Biggest single source of contributors. Expect volume and AI-slop PRs; set up claim caps and a merge bar before it starts |
| [Hacktoberfest](https://hacktoberfest.com/) | Global (DigitalOcean, MLH, DEV) | topic (`hacktoberfest` topic or `hacktoberfest-accepted` label) | Add the topic any time before October | 1–31 Oct | No | XL (115k in 2026) | **2026 change: PRs no longer earn rewards.** The event moved to open-weight models and open source AI Fests after maintainers burned out on spam PRs. About 147k repos still carry the topic, so it still works as discovery, but expect far less PR volume than past years |
| [Google Summer of Code (GSoC)](https://summerofcode.withgoogle.com/) | Global | org | Org applications 19 Jan – 3 Feb 2026; usually mid-Jan to early Feb; 2027 dates not yet published | May – Aug (flexible up to Nov) | Yes, $1,500–$6,600 | L (700+ orgs) | Hard for a young single-repo project to get accepted. The common route is joining an **umbrella org** (Python Software Foundation, NumFOCUS, OSGeo, CERN-HSF, Apache) as a sub-project |

### Medium (seasonal "of Code" programs, mostly India)

| Program | Organizer | Project window | Coding window | Size | Notes |
|---|---|---|---|---|---|
| [Social Winter of Code (SWoC)](https://www.swoc.in/) | SWoC (Season 7) | Project Admin registration 20 Aug – 31 Dec 2026; projects announced 15 Dec | 1 Jan – 30 Mar 2027 | L | Live leaderboard and certificates. **Open now** |
| [Winter of Code Social (WOCS)](https://woc.codesocial.tech/) | Code Social | Registration 1 Oct – 31 Dec 2026 | 1 Nov 2026 – 31 Jan 2027 | M–L | Labels `wocs` plus `level 1/2/3` (2, 5 or 11 points), set before merge; PR webhook required. |
| [Social Summer of Code (SSoC)](https://socialsummerofcode.com/) | SSoC (Season 5 in 2026) | Project and mentor registration 1 Apr – 30 May 2026 | 1 Jun – Aug | M–L | Fills the summer gap if you are not in GSSoC |
| [Nexus Spring of Code (NSoC)](https://www.nsoc.in/) | Nexus / BYAMN | Registration from ~23 Mar; projects announced ~28 Apr (2026) | ~45 days, Apr – 15 May; also a Winter Edition | M | Short and intense |
| [Apertre](https://opensourceweekend.org/events/apertre-30-2026) | Resourcio Community | Before February *(verify)* | 30 days (2026: 1 Feb – 1 Mar) | M | Prize pool and swag |
| [Kharagpur Winter of Code (KWoC)](https://kwoc.kossiitkgp.org/) | KOSS, IIT Kharagpur | Mentors register projects in November; list published last week of Nov | 5 weeks, Dec – Jan | M | Needs at least 2 open issues and a well-documented README |
| [Delta Winter of Code (DWoC)](https://dwoc.io/) | Delta Force, NIT Trichy | Nov *(verify)* | Dec – Jan | S–M | |
| [JGEC Winter of Code (JWoC)](https://jgec-winter-of-code.github.io/) | Developers' JGEC | Projects announced 30 Dec | 5 Jan – 19 Feb | S–M | |
| [Winter of Code (GDG on Campus IIIT Kalyani)](https://winter-of-code-5.devfolio.co/) | GDG IIIT Kalyani | Dec *(verify)* | Jan (2026 edition: 10–25 Jan) | S–M | |
| [Winter of Code 6.0](https://www.startupgrantsindia.com/competitions/winter-of-code-2026) | Independent | Registration 20 Dec – 31 Dec 2026 | Early 2027 *(verify)* | S–M | |
| [Winter of Code (Devfolio edition)](https://winter-of-code-4.devfolio.co/) | Devfolio-hosted | Before mid-October | 14 Oct – 30 Nov 2026 | S–M | |
| [GirlScript Winter of Contributing (GWOC)](https://github.com/hrugved06/winter-of-contributing) | GirlScript | *(verify)* | 3 months | M | Content and docs focused |
| [OpenCode](https://opencodeiiita.github.io/) | IIIT Allahabad | *(verify)* | Dec – Jan | S–M | |
| [NJACK Winter of Code](https://njackwinterofcode.github.io/) | IIT Patna | *(verify)* | Dec – Jan | S | |
| [Cross Winter of Code](https://crosswoc.ieeedtu.in/) | IEEE DTU | *(verify)* | Winter | S | |
| [DevScript Winter of Code](https://devscript.tech/woc/) | DevScript | *(verify)* | Dec – Mar | S | |
| [Hack Club SRM Summer of Code](https://github.com/Hack-Club-SRM/HCSSoC) | Hack Club SRM | *(verify)* | Jun – Jul | S | |
| [SLoP (Semester Long Projects)](https://slop.dscdaiict.in/) | DSC DA-IICT | *(verify)* | Sep – Nov | S | |

**Small college programs come and go each year.** Search "winter of code <year> project admin" in October and "summer of code <year> project admin" in March to catch new ones.

### Year-round coverage with no dead zone

A repo that joins one program gets a wave, then silence when it ends. Programs can be chained back to back:

```
Jan ─ Mar   SWoC            (register Aug – Dec)
Feb ─ Mar   Apertre
Apr ─ May   NSoC            (register Mar)
May ─ Aug   GSSoC           (apply Mar)   or   SSoC Jun – Aug (register Apr – May)
Oct         Hacktoberfest   (topic; discovery only since 2026)
Nov ─ Jan   WOCS            (register Oct – Dec)
Dec ─ Feb   KWoC / DWoC / JWoC
```

Being in two programs at once is normal. Make program tracking **opt-in per PR** (a checkbox in the PR template) so contributors who are not in a program are left alone.

---

## 2. Organization programs (paid, an org applies, often brings or finds funding)

Fewer contributors, but they stay longer and do bigger work.

| Program | Region | How a project joins | Window | Stipend | Notes |
|---|---|---|---|---|---|
| [Outreachy](https://www.outreachy.org/docs/community/) | Global, for people facing systemic bias | Community applies, provides at least one mentor and funds interns (~$6,500–7,000 each). Humanitarian and open science communities can ask the general fund | May cohort: call in Feb. Dec cohort: community deadline ~11 Sep 2026, internship 7 Dec – 8 Mar | $7,000 | Co-mentoring encouraged |
| [European Summer of Code (ESoC)](https://www.esoc.dev/) | Europe, contributors worldwide | Fill the project onboarding form; optionally affiliate with an ESoC hub. Sponsors donate a stipend (Option A) or hire as a paid internship (Option B) | Batch 1: 18 Feb – 18 Mar; Batch 2: 19 Mar – 16 Apr | €4,800 per 3 months FTE | Aimed at contributors new to open source; applied AI projects welcome |
| [Code for GovTech (C4GT) DMP](https://github.com/CodeForGoodTech/C4GT/wiki/How-to-participate-as-an-organisation) | India, international form available | Org lists issues using the mandatory DMP issue template | Issues before April; cohort runs ~3 months | ₹1,00,000 | Digital public goods, DPI and tech-for-good projects only |
| [OSPP (Open Source Promotion Plan)](https://summer-ospp.ac.cn/) | China (ISCAS), students worldwide | Community applies and publishes tasks | Student apps May – Jun; coding Jul – Sep | ¥4,000–12,000 | 2026 added a Pioneer track (broad focus areas instead of fixed tasks) |
| [Grace Hopper Open Source Day](https://ghc.anitab.org/programs-and-awards/open-source-day/) | Global (AnitaB.org) | Apply via the GHC Call for Participation; project needs at least one woman or non-binary core maintainer, mentors, and triaged good first issues | CFP 29 Jan – 27 Feb 2026 | No (one-day event) | Selected partners get free virtual GHC registration |
| [Korea OSS Contribution Academy](https://www.contribution.ac/) | Korea (Ministry of Science and ICT) | Mentors propose projects | Experience track 6 weeks; participation track 13 weeks (mentees chosen late June) | Govt-funded | Needs Korean-speaking mentors |
| [She Code Africa Contributhon](https://shecodeafrica.org/) | Africa, women | Mentor organizations partner | 8 weeks *(verify season)* | Stipend for participants | Docs, design, QA and code roles |
| [MLH Global Hack Week: Open Source](https://ghw.mlh.com/events) | Global | Projects can offer challenges *(verify)* | 4–10 Dec 2026 (also Hacktoberfest week in Oct) | No | Monthly themed weeks; good for a burst of first-timers |
| [24 Pull Requests](https://24pullrequests.com/) | Global | Add your project on the site | 1–24 Dec | No | Small, friendly, December only |
| [MLH Fellowship](https://fellowship.mlh.io/) | Global | Partner projects, mostly by MLH invitation | Spring, summer and fall batches | Need-based stipend | Recent batches had few matches for applicants in India |

---

## 3. Foundation-only mentorships (your project must live under the foundation)

You cannot apply as an independent repo. They matter if you donate the project to a foundation or become a sub-project of one.

| Program | Who can host | Stipend |
|---|---|---|
| [LFX Mentorship](https://mentorship.lfx.linuxfoundation.org/) | Linux Foundation projects (CNCF, OpenSSF, LF AI & Data, …); three terms a year | $3,000–6,600 |
| [Linux Kernel Mentorship](https://wiki.linuxfoundation.org/lkmp) | Linux kernel | None |
| [LF Decentralized Trust Mentorship](https://lf-decentralized-trust-mentorships.github.io/mentorship-program/main/) | LF Decentralized Trust (ex-Hyperledger) | $3,000–6,600 |
| [Open Mainframe Project Mentorship](https://openmainframeproject.org/community/mentorship-program/) | Open Mainframe Project | Stipend |
| [CNCF Merge Forward Buddy](https://www.linkedin.com/company/merge-forward-community/) | CNCF projects | None |
| [Kubernetes Release Shadows](https://github.com/kubernetes/sig-release/blob/master/release-team/shadows.md) | Kubernetes SIG Release | None |
| [Season of KDE](https://season.kde.org/) | KDE (2026: proposals by 14 Jan, work 23 Jan – 20 Mar) | None |
| [Djangonaut Space](https://djangonaut.space/) | Django ecosystem (Session 7: apps 14–28 Aug, starts 12 Oct) | None |
| [Julia Summer of Code](https://julialang.org/jsoc/) | Julia ecosystem | Stipend |
| [Summer of Haskell](https://summer.haskell.org/) | Haskell ecosystem | Stipend |
| [Swift Mentorship](https://www.swift.org/mentorship/) | Swift ecosystem | None |
| [Summer of Bitcoin](https://www.summerofbitcoin.org/) | Bitcoin projects | $3,000 in BTC |
| [Ethereum Protocol Fellowship](https://blog.ethereum.org/2026/04/30/epf-7) | Ethereum protocol (Jun – Nov 2026) | Monthly stipend |
| [Igalia Coding Experience](https://www.igalia.com/coding-experience/) | Igalia's projects (browsers, graphics, compilers) | $7,000 |
| [FOSSASIA Internship](https://fossasia.org/internship) | FOSSASIA projects | Varies |
| [FOSSEE Summer Fellowship](https://fossee.in/) | IIT Bombay FOSSEE projects | Stipend |
| [FOSS Overflow](https://fossoverflow.dev/) | IIT Bhilai OpenLake projects | Stipend |
| [Processing Foundation Fellowships](https://processingfoundation.org/fellowships) | Processing, p5.js | Stipend |
| [sktime Mentoring](https://www.sktime.net/en/latest/get_involved/mentoring.html) | sktime | Varies |
| [KubeStellar IFoS](https://kubestellar.io/en/programs/ifos) | KubeStellar | None |
| [OSRE](https://ucsc-ospo.github.io/osre/) | UC Santa Cruz OSPO and partner research projects | Varies |
| [Taiwan Fellowship](https://taione.org/fellowship/about) | Taiwan students only | NT$20,000/month |

---

## 4. Always-on discovery listings (free; add your repo once)

No season and no application window. Each one is a permanent stream of people looking for issues.

| Listing | How to get listed | Requirements |
|---|---|---|
| GitHub itself | Use the exact label `good first issue` (with spaces) and `help wanted`; set repo topics | GitHub's `/contribute` page and good-first-issue recommendations only pick up the exact label names. A `good-first-issue` typo hides you |
| [goodfirstissue.dev](https://goodfirstissue.dev/) | Pull request to its repo | 3+ open beginner-labelled issues, 10+ contributors, README with setup, CONTRIBUTING, recent activity, OSI license |
| [Up For Grabs](https://up-for-grabs.net/) | Pull request adding a YAML file that names your newcomer label | Maintainers ready to mentor |
| [For Good First Issue](https://forgoodfirstissue.github.com/) | Pull request | Social impact or digital public good projects, sorted by UN goal |
| [CodeTriage](https://www.codetriage.com/) | Add the repo | Sends one of your issues by email to subscribers daily |
| [awesome-for-beginners](https://github.com/MunGell/awesome-for-beginners) | Pull request | Beginner label and an active repo |
| [First Timers Only](https://www.firsttimersonly.com/) | Use the `first-timers-only` label | Issues reserved for someone's first ever PR |
| [Open Source Radar](https://tanbirramim.github.io/open-source-radar/) | Automatic | Shows unassigned good first issues with no linked PR, so stale claims hide you |
| `hacktoberfest` topic | Repo topic | Still searched in October even without PR rewards |

---

## 5. Bounty platforms (money on issues)

| Platform | Model | Warning |
|---|---|---|
| [Algora](https://algora.io/) | Maintainers or sponsors fund issues; paid on merge | Fresh bounties draw 8 to 158 competing AI-agent PRs within hours. Only use on well-specified issues with tests, and cap claims |
| [Opire](https://opire.dev/) | Anyone can place a bounty on any issue; pays on merge (Stripe or crypto) | Same flood risk |
| [IssueHunt](https://issuehunt.io/) | Fund issues, contributors claim | Same flood risk |

Bounties grow PR count, not community. Use them for specific hard issues, never as the main contributor strategy.

---

## 6. Maintainer perks (apply once the project has traction)

Not contributor programs, but they cut costs and add credibility ("supported by …" in the README). Most look at stars, contributors or activity.

| Area | Programs |
|---|---|
| AI tools | [Claude for Open Source](https://claude.com/contact-sales/claude-for-oss) (6 months of a top Claude plan; one way to qualify is 20+ external contributors with merged PRs in 12 months), [Codex for Open Source](https://openai.com/form/codex-for-oss/), [Codex Open Source Fund](https://openai.com/form/codex-open-source-fund/) (up to $25k API credits), [GitHub Copilot Pro for maintainers](https://docs.github.com/en/copilot/managing-copilot/managing-copilot-as-an-individual-subscriber/managing-your-github-copilot-pro-subscription/getting-free-access-to-copilot-pro-as-a-student-teacher-or-maintainer), [CodeRabbit](https://www.coderabbit.ai/), [Greptile](https://www.greptile.com/open-source), [Sourcery](https://sourcery.ai/pricing) |
| Hosting | [Vercel Open Source Program](https://vercel.com/open-source-program) ($3,600 credits, cohorts), [Netlify Open Source](https://www.netlify.com/open-source/), [Cloudflare Project Alexandria](https://www.cloudflare.com/lp/project-alexandria/), [DigitalOcean](https://digitalocean.com/open-source/credits-for-projects) ($60/yr at 100★ up to $20k/yr at 10k★), [Neon](https://neon.com/programs/open-source), [Upstash](https://upstash.com/open-source), [Convex](https://www.convex.dev/open-source-program), [Docker DSOS](https://docs.docker.com/docker-hub/repos/manage/trusted-content/dsos-program/) |
| Monitoring | [Sentry for Open Source](https://sentry.io/for/open-source/), [Datadog](https://www.datadoghq.com/partner/open-source/) |
| Dev tools | [JetBrains OSS licenses](https://www.jetbrains.com/community/opensource/), [1Password](https://github.com/1Password/for-open-source), [GitBook](https://docs.gitbook.com/account-management/plans/apply-for-the-non-profit-open-source-plan), [Mintlify](https://www.mintlify.com/oss-program), [Crowdin](https://crowdin.com/page/open-source-project-setup-request) (translations, which is also a great beginner contribution path), [Algolia](https://www.algolia.com/for-open-source), [Zulip](https://zulip.com/for/open-source/), [GitLab for Open Source](https://about.gitlab.com/solutions/open-source/), [Atlassian](https://www.atlassian.com/software/views/open-source-license-request) |
| CI and quality | [Blacksmith](https://www.blacksmith.sh/pricing#oss), [CircleCI](https://circleci.com/open-source/), [Semaphore](https://semaphore.io/open-source), [Codecov](https://about.codecov.io/for/open-source/), [SonarQube Cloud](https://www.sonarsource.com/open-source-editions/sonarqube-cloud/), [Snyk](https://snyk.io/open-source/), [Chromatic](https://chromatic.com/docs/open-source), [BrowserStack](https://www.browserstack.com/open-source), [Argos](https://argos-ci.com/docs/open-source) |

Full, maintained list: [awesome-oss-perks](https://github.com/Aniket-508/awesome-oss-perks).

## 7. Funding

| Source | What |
|---|---|
| [GitHub Sponsors](https://github.com/sponsors), [Open Collective](https://opencollective.com/) | Recurring donations; add `.github/FUNDING.yml` |
| [GitHub Secure Open Source Fund](https://github.com/open-source/github-secure-open-source-fund) | $10,000 per project ($6k during a three-week program, $2k at 6 and 12 months) |
| [FLOSS/fund](https://floss.fund/) | Zerodha, India, global applicants |
| [NLnet / NGI](https://nlnet.nl/) | €5,000–50,000 first grant; deadline every two months |
| [Sovereign Tech Agency](https://www.sovereign.tech/) | Fund for critical infrastructure; Fellowship (2026 apps closed 6 Apr) |
| [Microsoft FOSS Fund](https://github.com/microsoft/foss-fund) | Nominated by Microsoft engineers |
| [Prototype Fund](https://prototypefund.de/), [Open Technology Fund](https://www.opentech.fund/) | Grants for public-interest tech |

---

## 8. Dead or dormant: don't send people here

| Program | Status |
|---|---|
| Google Season of Docs | Ended 2025; repo archived 1 May 2025 |
| Google Code-in | Ended 2019 |
| Rails Girls Summer of Code | Inactive |
| Microsoft RL Open Source Fest | Inactive |
| X.Org Endless Vacation of Code | Inactive |
| Alibaba Summer of Code, Tor Summer of Privacy, Segment Open Fellowship | Inactive |
| GitHub Externship / Octernships | No current cohort found *(verify)* |

---

## Sources

- Program lists cross-checked: [yashisrani/List-of-OpenSource-Programs](https://github.com/yashisrani/List-of-OpenSource-Programs), [deepanshu1422/List-Of-Open-Source-Internships-Programs](https://github.com/deepanshu1422/List-Of-Open-Source-Internships-Programs), [ayush-sleeping/Every-Open-Source-Programs](https://github.com/ayush-sleeping/Every-Open-Source-Programs), [Astroxphiliauxx/open-source-guide-2026](https://github.com/Astroxphiliauxx/open-source-guide-2026), [osprograms.dev](https://www.osprograms.dev/)
- Hacktoberfest 2026 change: [hacktoberfest.com](https://hacktoberfest.com/), [Open {re}Source: Hacktoberfest lessons](https://openresource.dev/articles/hacktoberfest/)
- Discovery listings: [Open {re}Source: Finding a project](https://openresource.dev/guide/contributing/finding-open-source-projects/)
- Bounties: [OSS.Fund bounty platforms](https://www.oss.fund/guides/open-source-bounty-platforms/), [dev.to: bounties in 2026](https://dev.to/timmothybuilder/how-to-find-and-win-open-source-bounties-in-2026-2b4b)
- Funding: [OSS.Fund grants 2026](https://www.oss.fund/guides/open-source-grants-2026/), [Sovereign Tech Fellowship](https://www.sovereign.tech/news/2026-fellowship-applications-open)
- Outreachy: [Community guide](https://www.outreachy.org/docs/community/)
- ESoC: [esoc2026 README](https://github.com/european-summer-of-code/esoc2026/blob/main/README.md)
- C4GT: [How to participate as an organisation](https://github.com/CodeForGoodTech/C4GT/wiki/How-to-participate-as-an-organisation)
- Season of Docs end: [google/season-of-docs](https://github.com/google/season-of-docs)
