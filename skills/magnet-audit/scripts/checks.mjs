// The Contributor-Readiness checks. 100 points across 7 categories.
// Every check returns { earned, detail } or { skipped } when it needs data the run doesn't have.
// See ../references/scoring.md for the reasoning behind each threshold.

export const CATEGORIES = [
  { id: 'first-impression', title: 'First impression', points: 15 },
  { id: 'docs', title: 'Contributor docs', points: 20 },
  { id: 'onboarding', title: 'Time to first PR', points: 15 },
  { id: 'issues', title: 'Issue supply', points: 20 },
  { id: 'response', title: 'Responsiveness', points: 15 },
  { id: 'automation', title: 'Automation', points: 10 },
  { id: 'recognition', title: 'Recognition', points: 5 },
];

const GFI = 'good first issue';
const HELP = 'help wanted';
const MAINTAINER = new Set(['OWNER', 'MEMBER', 'COLLABORATOR']);

// ---------- helpers ----------

const docPath = (files, name) =>
  files.list().find((p) => new RegExp(`^(\\.github/|docs/)?${name}(\\.(md|markdown|rst|txt|adoc))?$`, 'i').test(p)) || null;

const readme = (files) => {
  const p = files.list().find((x) => /^readme(\.(md|markdown|rst|txt|adoc))?$/i.test(x));
  return p ? files.read(p) || '' : '';
};

const contributing = (files) => {
  const p = docPath(files, 'contributing');
  return p ? files.read(p) || '' : '';
};

const workflows = (files) =>
  files
    .list()
    .filter((p) => /^\.github\/workflows\/[^/]+\.ya?ml$/i.test(p))
    .map((p) => ({ path: p, text: files.read(p) || '' }));

const anyWorkflow = (files, test) => workflows(files).find((w) => test(w.text)) || null;

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const hours = (ms) => ms / 36e5;
const fmtHours = (h) => (h < 48 ? `${Math.round(h)}h` : `${Math.round(h / 24)}d`);
const step = (value, table) => {
  for (const [min, pts] of table) if (value >= min) return pts;
  return 0;
};

// "No accounts, keys or services", "No environment variables are needed", "no API key required"
const NO_SETUP = /\bno (accounts?|(api )?keys?|environment variables|env vars|secrets|services)\b[^.\n]{0,60}(needed|required|to set up|or services|or api keys)|\bno (environment variables|env vars|api keys?) (are |is )?(needed|required)/i;

const needApi = (ctx) => (ctx.api ? null : { skipped: 'needs GitHub data (pass --repo or run inside a GitHub checkout)' });

// ---------- checks ----------

export const CHECKS = [
  // First impression (15)
  {
    id: 'readme', category: 'first-impression', points: 3, title: 'README that explains the project',
    fix: 'Write a README with what the project does, a screenshot or demo, and how to run it.', skill: 'magnet-readme',
    run: ({ files }) => {
      const text = readme(files);
      if (!text) return { earned: 0, detail: 'no README' };
      if (text.length < 1500) return { earned: 1, detail: `README is short (${text.length} chars)` };
      return { earned: 3, detail: `README ${text.length} chars` };
    },
  },
  {
    id: 'license', category: 'first-impression', points: 3, title: 'Open source license',
    fix: 'Add a LICENSE file (MIT or Apache-2.0 are the usual picks). Many contributors and every program require one.', skill: 'magnet-setup',
    run: ({ files, api }) => {
      const file = files.list().find((p) => /^(license|licence|copying)(\.[a-z]+)?$/i.test(p));
      const spdx = api?.meta?.license?.spdx_id;
      if (file || (spdx && spdx !== 'NOASSERTION')) return { earned: 3, detail: spdx && spdx !== 'NOASSERTION' ? spdx : file };
      return { earned: 0, detail: 'no license found' };
    },
  },
  {
    id: 'description-topics', category: 'first-impression', points: 3, title: 'Repo description and topics',
    fix: 'Set a one-line description and at least 3 topics (language, framework, domain). Topics are how people and programs find repos.', skill: 'magnet-launch',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const { description, topics = [] } = ctx.api.meta;
      const earned = (description ? 1 : 0) + (topics.length >= 3 ? 2 : topics.length ? 1 : 0);
      return { earned, detail: `${description ? 'description set' : 'no description'}, ${topics.length} topics` };
    },
  },
  {
    id: 'readme-contributing', category: 'first-impression', points: 3, title: 'README invites contributors',
    fix: 'Add a "Contributing" section to the README that links CONTRIBUTING.md and good first issues.', skill: 'magnet-readme',
    run: ({ files }) => {
      const text = readme(files);
      const hasSection = /^#{1,3}\s.*contribut/im.test(text);
      const hasLink = /contributing\.md|good[ %20+-]first[ %20+-]issue/i.test(text);
      return { earned: (hasSection ? 2 : 0) + (hasLink ? 1 : 0), detail: `${hasSection ? 'has' : 'no'} contributing section, ${hasLink ? 'links' : 'no links'} to the guide or issues` };
    },
  },
  {
    id: 'visual', category: 'first-impression', points: 3, title: 'Screenshot, demo or live link',
    fix: 'Show the project working: a screenshot or GIF at the top of the README and a live demo or homepage link.', skill: 'magnet-readme',
    run: ({ files, api }) => {
      const text = readme(files);
      const image = /!\[[^\]]*\]\([^)]+\.(png|jpe?g|gif|webp|svg|mp4)|<img\s|<video\s|<picture>/i.test(text);
      const homepage = Boolean(api?.meta?.homepage) || /\b(demo|live|website|homepage|try it|playground|docs site)\b[^\n]{0,60}https?:\/\/|https?:\/\/[^\s)]+[^\n]{0,20}\b(demo|live)\b/i.test(text);
      return { earned: (image ? 2 : 0) + (homepage ? 1 : 0), detail: `${image ? 'has' : 'no'} image in README, ${homepage ? 'live link or homepage set' : 'no homepage or demo link'}` };
    },
  },

  // Contributor docs (20)
  {
    id: 'contributing', category: 'docs', points: 5, title: 'CONTRIBUTING guide with setup steps',
    fix: 'Add CONTRIBUTING.md: how to claim an issue, set up locally (copy-paste commands), branch and PR rules, and what reviewers check.', skill: 'magnet-setup',
    run: ({ files }) => {
      const text = contributing(files);
      if (!text) return { earned: 0, detail: 'no CONTRIBUTING' };
      const full = text.length >= 1500 && /```/.test(text);
      return { earned: full ? 5 : 3, detail: full ? `CONTRIBUTING ${text.length} chars with commands` : 'CONTRIBUTING is thin (short or no commands)' };
    },
  },
  {
    id: 'code-of-conduct', category: 'docs', points: 3, title: 'Code of conduct',
    fix: 'Add CODE_OF_CONDUCT.md (Contributor Covenant). Programs like GSSoC, Outreachy and GSoC expect one.', skill: 'magnet-setup',
    run: ({ files }) => (docPath(files, 'code_of_conduct') || docPath(files, 'code-of-conduct') ? { earned: 3, detail: 'present' } : { earned: 0, detail: 'missing' }),
  },
  {
    id: 'security', category: 'docs', points: 2, title: 'Security policy',
    fix: 'Add SECURITY.md that points to private vulnerability reporting, so nobody posts an exploit in a public issue.', skill: 'magnet-setup',
    run: ({ files }) => (docPath(files, 'security') ? { earned: 2, detail: 'present' } : { earned: 0, detail: 'missing' }),
  },
  {
    id: 'issue-forms', category: 'docs', points: 4, title: 'Issue forms',
    fix: 'Add YAML issue forms (bug, feature, task) with required fields, so issues arrive with what you need.', skill: 'magnet-setup',
    run: ({ files }) => {
      const tpl = files.list().filter((p) => /^\.github\/ISSUE_TEMPLATE\/[^/]+\.(ya?ml|md)$/i.test(p) && !/config\.ya?ml$/i.test(p));
      const forms = tpl.filter((p) => /\.ya?ml$/i.test(p));
      if (forms.length >= 2) return { earned: 4, detail: `${forms.length} issue forms` };
      if (tpl.length) return { earned: 2, detail: `${tpl.length} template(s), ${forms.length} form(s)` };
      return { earned: 0, detail: 'no issue templates' };
    },
  },
  {
    id: 'issue-config', category: 'docs', points: 2, title: 'Issue chooser routes questions away',
    fix: 'Add .github/ISSUE_TEMPLATE/config.yml with blank_issues_enabled: false and contact links for questions and security reports.', skill: 'magnet-setup',
    run: ({ files }) => {
      const p = files.list().find((x) => /^\.github\/ISSUE_TEMPLATE\/config\.ya?ml$/i.test(x));
      if (!p) return { earned: 0, detail: 'no config.yml' };
      const text = files.read(p) || '';
      const ok = /blank_issues_enabled:\s*false/i.test(text) || /contact_links/i.test(text);
      return { earned: ok ? 2 : 1, detail: ok ? 'blank issues off or contact links set' : 'config.yml present but default' };
    },
  },
  {
    id: 'pr-template', category: 'docs', points: 2, title: 'Pull request template',
    fix: 'Add .github/pull_request_template.md with "Closes #", how to test, screenshots and a short checklist.', skill: 'magnet-setup',
    run: ({ files }) =>
      files.list().some((p) => /(^|\/)pull_request_template\.md$/i.test(p) || /^\.github\/PULL_REQUEST_TEMPLATE\//i.test(p))
        ? { earned: 2, detail: 'present' }
        : { earned: 0, detail: 'missing' },
  },
  {
    id: 'ai-policy', category: 'docs', points: 2, title: 'AI contribution policy',
    fix: 'State your AI policy in CONTRIBUTING (allowed or not, and that authors must be able to explain every line). In 2026 most PR floods are AI-generated.', skill: 'magnet-setup',
    run: ({ files }) => {
      const text = contributing(files);
      const ok = /(\bAI\b|LLM|Copilot|ChatGPT|Claude|generated)[^\n]{0,80}(policy|tools?|allowed|welcome|disclose|explain)|AI policy/i.test(text);
      return { earned: ok ? 2 : 0, detail: ok ? 'AI policy found' : 'no AI policy in CONTRIBUTING' };
    },
  },

  // Time to first PR (15)
  {
    id: 'quickstart', category: 'onboarding', points: 4, title: 'Copy-paste setup commands',
    fix: 'Put a fenced block with the exact clone, install and run commands in the README or CONTRIBUTING.', skill: 'magnet-setup',
    run: ({ files }) => {
      const text = `${readme(files)}\n${contributing(files)}`;
      const blocks = text.match(/```[\s\S]*?```/g) || [];
      const ok = blocks.some((b) => /(git clone|npm (i|install|ci)|pnpm (i|install)|yarn( install)?\b|bun install|pip install|poetry install|uv sync|cargo (build|run)|go (build|run|mod)|make\b|docker compose|mvn |gradle)/i.test(b));
      return { earned: ok ? 4 : 0, detail: ok ? 'setup commands found' : 'no setup commands in a code block' };
    },
  },
  {
    id: 'ci', category: 'onboarding', points: 3, title: 'CI runs on pull requests',
    fix: 'Add a GitHub Actions workflow that runs lint and tests on every pull request, so contributors get feedback without waiting for you.', skill: 'magnet-bots',
    run: ({ files }) => {
      const w = anyWorkflow(files, (t) => /\bpull_request\b(?!_target)/.test(t) && /\bruns-on\b/.test(t));
      return w ? { earned: 3, detail: w.path } : { earned: 0, detail: 'no workflow on pull_request' };
    },
  },
  {
    id: 'env-example', category: 'onboarding', points: 3, title: 'Environment variables documented',
    fix: 'Commit a .env.example with every variable and a comment on where to get each value (or a safe default).', skill: 'magnet-setup',
    run: ({ files }) => {
      const example = files.list().find((p) => /(^|\/)\.env\.(example|sample|template|dist)$|(^|\/)env\.example$/i.test(p));
      if (example) return { earned: 3, detail: example };
      const docs = `${readme(files)}\n${contributing(files)}`;
      if (NO_SETUP.test(docs)) return { earned: 3, detail: 'docs say no keys or env vars are needed' };
      const mentionsEnv = /\b(api[_ ]?key|secret|access token|\.env\b|environment variables?)/i.test(docs);
      return mentionsEnv ? { earned: 0, detail: 'docs mention keys or .env but no .env.example' } : { earned: 3, detail: 'no environment setup needed' };
    },
  },
  {
    id: 'devcontainer', category: 'onboarding', points: 3, title: 'One-click dev environment',
    fix: 'Add .devcontainer/devcontainer.json so contributors can open a ready Codespace instead of installing your toolchain.', skill: 'magnet-setup',
    run: ({ files }) => {
      const p = files.list().find((x) => /^\.devcontainer(\/[^/]+)?\/devcontainer\.json$|^\.devcontainer\.json$|^\.gitpod\.ya?ml$/i.test(x));
      return p ? { earned: 3, detail: p } : { earned: 0, detail: 'no devcontainer or Gitpod config' };
    },
  },
  {
    id: 'demo-mode', category: 'onboarding', points: 2, title: 'Runs without accounts or keys',
    fix: 'Offer a mode that runs on sample data with no API keys or database (for example a `dev:demo` script). Contributors doing UI or docs work can then skip the backend setup entirely.', skill: 'magnet-setup',
    run: ({ files }) => {
      const pkg = files.read('package.json') || '';
      const text = `${readme(files)}\n${contributing(files)}`;
      const ok = /"(dev|start):(demo|mock|offline)"/.test(pkg) || NO_SETUP.test(text) || /\b(demo mode|mock data|sample data|without (any )?(api )?keys|seed (data|script))\b/i.test(text);
      return { earned: ok ? 2 : 0, detail: ok ? 'demo or sample-data mode found' : 'no keyless mode mentioned' };
    },
  },

  // Issue supply (20)
  {
    id: 'gfi-count', category: 'issues', points: 6, title: 'Open good first issues',
    fix: 'Keep 5–10 open issues labelled exactly `good first issue`, each with files to touch and acceptance criteria.', skill: 'magnet-issues',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const n = ctx.api.gfi.length;
      return { earned: step(n, [[8, 6], [5, 5], [3, 4], [1, 2]]), detail: `${n} open \`${GFI}\`` };
    },
  },
  {
    id: 'gfi-free', category: 'issues', points: 4, title: 'Beginner issues are actually free',
    fix: 'Free up claimed-but-idle issues: auto-unassign after 7 days without a PR and cap claims per person.', skill: 'magnet-bots',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const all = ctx.api.gfi;
      if (!all.length) return { earned: 0, detail: 'no good first issues to claim' };
      const free = all.filter((i) => !i.assignees?.length).length;
      const share = free / all.length;
      return { earned: share >= 0.6 ? 4 : share >= 0.3 ? 2 : 0, detail: `${free}/${all.length} unassigned` };
    },
  },
  {
    id: 'help-wanted', category: 'issues', points: 2, title: 'Help wanted issues',
    fix: 'Label bigger, well-scoped issues `help wanted` for returning contributors.', skill: 'magnet-issues',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const n = ctx.api.helpWanted.length;
      return { earned: n >= 3 ? 2 : n ? 1 : 0, detail: `${n} open \`${HELP}\`` };
    },
  },
  {
    id: 'label-names', category: 'issues', points: 2, title: 'Standard label names',
    fix: 'Rename look-alike labels (good-first-issue, first-timers, help-wanted) to the exact GitHub names `good first issue` and `help wanted`. GitHub discovery only reads the exact names.', skill: 'magnet-setup',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const names = ctx.api.labels.map((l) => l.name);
      const lookalikes = names.filter(
        // Whole-name matches only: "good-first-issue" is a look-alike, a namespaced "E-help-wanted" is a scheme of its own.
        (n) => (/^good[\s_-]*first[\s_-]*issues?$/i.test(n) && n !== GFI) || (/^help[\s_-]*wanted$/i.test(n) && n !== HELP),
      );
      // Open issues found under the exact name prove the label exists, even past the label-list cap.
      const inUse = { [GFI]: ctx.api.gfi?.length, [HELP]: ctx.api.helpWanted?.length };
      const missing = [GFI, HELP].filter((n) => !names.includes(n) && !inUse[n]);
      const earned = lookalikes.length ? 0 : missing.length ? 1 : 2;
      return { earned, detail: lookalikes.length ? `look-alikes: ${lookalikes.join(', ')}` : missing.length ? `missing: ${missing.join(', ')}` : 'exact names in use' };
    },
  },
  {
    id: 'difficulty', category: 'issues', points: 3, title: 'Difficulty levels',
    fix: 'Add 3 difficulty labels (for example `level: beginner/intermediate/advanced`). Programs map points to them.', skill: 'magnet-setup',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const lv = ctx.api.labels.filter((l) => /\b(level|difficulty|easy|medium|hard|beginner|intermediate|advanced|size)\b/i.test(l.name));
      return { earned: lv.length >= 3 ? 3 : lv.length ? 1 : 0, detail: `${lv.length} difficulty-style labels` };
    },
  },
  {
    id: 'gfi-quality', category: 'issues', points: 3, title: 'Beginner issues are specific',
    fix: 'Rewrite beginner issues with: what and why, the files to start from, expected outcome and acceptance criteria.', skill: 'magnet-issues',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const all = ctx.api.gfi;
      if (!all.length) return { earned: 0, detail: 'no good first issues' };
      const good = all.filter((i) => {
        const b = i.body || '';
        return b.length >= 300 && (/`[^`]+\.[a-z]{1,5}`|[\w-]+\/[\w./-]+\.[a-z]{1,5}/i.test(b) || /- \[ \]/.test(b));
      }).length;
      const share = good / all.length;
      return { earned: share >= 0.7 ? 3 : share >= 0.4 ? 2 : share > 0 ? 1 : 0, detail: `${good}/${all.length} name files or criteria` };
    },
  },

  // Responsiveness (15)
  {
    id: 'first-response', category: 'response', points: 8, title: 'Time to first maintainer response',
    fix: 'Answer new issues and PRs within a day or two, even if only to say when you will review. Saved replies and a weekly triage slot help.', skill: 'magnet-review',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const r = ctx.api.response;
      if (!r || r.samples < 3) return { earned: 4, detail: 'not enough outside issues or PRs in the last 180 days to measure' };
      const h = r.medianHours;
      return { earned: h <= 24 ? 8 : h <= 72 ? 6 : h <= 168 ? 3 : 0, detail: `median ${fmtHours(h)} over ${r.samples} outside issues/PRs` };
    },
  },
  {
    id: 'merge-time', category: 'response', points: 4, title: 'Time to merge outside PRs',
    fix: 'Review outside PRs within a week. Long waits are the top reason first-time contributors never come back.', skill: 'magnet-review',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const r = ctx.api.merge;
      if (!r || r.samples < 3) return { earned: 2, detail: 'fewer than 3 merged outside PRs to measure' };
      const d = r.medianHours / 24;
      return { earned: d <= 3 ? 4 : d <= 7 ? 3 : d <= 14 ? 2 : 0, detail: `median ${fmtHours(r.medianHours)} over ${r.samples} merged PRs` };
    },
  },
  {
    id: 'stale-prs', category: 'response', points: 3, title: 'Few abandoned open PRs',
    fix: 'Close or nudge PRs idle for 30+ days. A wall of stale PRs tells newcomers their work will rot too.', skill: 'magnet-review',
    run: (ctx) => {
      const skip = needApi(ctx);
      if (skip) return skip;
      const { open, stale } = ctx.api.prs;
      if (!open) return { earned: 3, detail: 'no open PRs' };
      const share = stale / open;
      return { earned: share <= 0.1 ? 3 : share <= 0.3 ? 2 : share <= 0.5 ? 1 : 0, detail: `${stale}/${open} open PRs idle 30+ days` };
    },
  },

  // Automation (10)
  {
    id: 'claim-bot', category: 'automation', points: 3, title: 'Self-serve issue claiming',
    fix: 'Install a claim bot: contributors comment `/assign` (or "can I work on this?") and get assigned, with a per-person cap.', skill: 'magnet-bots',
    run: ({ files }) => {
      const w = anyWorkflow(files, (t) => /issue_comment/.test(t) && /(addAssignees|\/assign|assignees)/i.test(t));
      const app = files.list().some((p) => /^\.github\/(take|assign)[^/]*\.ya?ml$/i.test(p));
      return w || app ? { earned: 3, detail: w ? w.path : 'assign app config' } : { earned: 0, detail: 'contributors must wait for you to assign them' };
    },
  },
  {
    id: 'auto-unassign', category: 'automation', points: 2, title: 'Idle claims expire',
    fix: 'Schedule a job that unassigns issues after 7 days with no linked PR, with a reminder first.', skill: 'magnet-bots',
    run: ({ files }) => {
      const w = anyWorkflow(files, (t) => /schedule:/.test(t) && /(removeAssignees|unassign)/i.test(t));
      return w ? { earned: 2, detail: w.path } : { earned: 0, detail: 'claimed issues can sit forever' };
    },
  },
  {
    id: 'welcome', category: 'automation', points: 2, title: 'First-timer welcome',
    fix: 'Greet first issues and first PRs automatically with what happens next and where to ask.', skill: 'magnet-bots',
    run: ({ files }) => {
      const w = anyWorkflow(files, (t) => /first-interaction|first[_ -]?time|welcome/i.test(t) && /(issues|pull_request)/.test(t));
      return w ? { earned: 2, detail: w.path } : { earned: 0, detail: 'no welcome message' };
    },
  },
  {
    id: 'auto-label', category: 'automation', points: 2, title: 'PRs labelled automatically',
    fix: 'Label PRs by type and path automatically so triage takes seconds.', skill: 'magnet-bots',
    run: ({ files }) => {
      const labeler = files.list().some((p) => /^\.github\/labeler\.ya?ml$/i.test(p));
      const w = anyWorkflow(files, (t) => /actions\/labeler|addLabels/.test(t) && /pull_request/.test(t));
      return labeler || w ? { earned: 2, detail: w ? w.path : '.github/labeler.yml' } : { earned: 0, detail: 'no PR labelling' };
    },
  },
  {
    id: 'stale', category: 'automation', points: 1, title: 'Stale handling',
    fix: 'Add actions/stale with long windows, exempting `good first issue` and program labels.', skill: 'magnet-bots',
    run: ({ files }) => {
      const w = anyWorkflow(files, (t) => /actions\/stale/.test(t));
      return w ? { earned: 1, detail: w.path } : { earned: 0, detail: 'no stale workflow' };
    },
  },

  // Recognition (5)
  {
    id: 'contributors-wall', category: 'recognition', points: 2, title: 'Contributors shown in the README',
    fix: 'Add a contributors wall (contrib.rocks image or all-contributors). People contribute to be seen.', skill: 'magnet-readme',
    run: ({ files }) => {
      const ok = /contrib\.rocks|all-contributors|allcontributors|contributors-img|graphs\/contributors|opencollective\.com\/[^/]+\/contributors/i.test(readme(files));
      return { earned: ok ? 2 : 0, detail: ok ? 'present' : 'missing' };
    },
  },
  {
    id: 'community', category: 'recognition', points: 1, title: 'A place to ask questions',
    fix: 'Turn on GitHub Discussions (or link a Discord) and point questions there from the issue chooser.', skill: 'magnet-setup',
    run: ({ files, api }) => {
      if (api?.meta?.has_discussions) return { earned: 1, detail: 'Discussions on' };
      const text = `${readme(files)}\n${contributing(files)}`;
      const ok = /discord\.(gg|com)|\/discussions|slack\.com|zulipchat|matrix\.to|gitter\.im/i.test(text);
      return { earned: ok ? 1 : 0, detail: ok ? 'chat or Discussions linked' : 'nowhere to ask questions' };
    },
  },
  {
    id: 'governance', category: 'recognition', points: 1, title: 'Path from contributor to maintainer',
    fix: 'Add GOVERNANCE.md, or a CONTRIBUTING section on becoming a maintainer: what earns trust, who decides, and how roles grow. A written ladder helps retention.',
    skill: 'magnet-retain',
    run: ({ files }) => {
      const gov = docPath(files, 'governance');
      if (gov) return { earned: 1, detail: gov };
      const text = contributing(files);
      const ladder = /becom(e|ing) a (maintainer|committer)|maintainer (ladder|path|role|track)|path to (maintainer|committer)|contributor to maintainer/i.test(text);
      return { earned: ladder ? 1 : 0, detail: ladder ? 'maintainer path in CONTRIBUTING' : 'no GOVERNANCE.md or maintainer path' };
    },
  },
  {
    id: 'funding', category: 'recognition', points: 1, title: 'Sponsor button',
    fix: 'Add .github/FUNDING.yml. Sponsors and OSS programs look for it.', skill: 'magnet-launch',
    run: ({ files }) => (files.list().some((p) => /^\.github\/FUNDING\.ya?ml$/i.test(p)) ? { earned: 1, detail: 'present' } : { earned: 0, detail: 'missing' }),
  },
];

export const TOTAL = CHECKS.reduce((s, c) => s + c.points, 0);

export function grade(score) {
  if (score >= 90) return { name: 'Magnet', color: '2ea043' };
  if (score >= 75) return { name: 'Ready', color: '3fb950' };
  if (score >= 50) return { name: 'Getting there', color: 'd29922' };
  return { name: 'Quiet', color: 'cf222e' };
}

export function runChecks(ctx) {
  const results = CHECKS.map((c) => {
    let r;
    try {
      r = c.run(ctx);
    } catch (e) {
      r = { skipped: `check failed: ${e.message}` };
    }
    return { id: c.id, category: c.category, title: c.title, points: c.points, fix: c.fix, skill: c.skill, ...r };
  });
  const scored = results.filter((r) => !r.skipped);
  const possible = scored.reduce((s, r) => s + r.points, 0);
  const earned = scored.reduce((s, r) => s + r.earned, 0);
  const score = possible ? Math.round((earned / possible) * 100) : 0;
  const categories = CATEGORIES.map((cat) => {
    const rs = results.filter((r) => r.category === cat.id);
    const done = rs.filter((r) => !r.skipped);
    return {
      ...cat,
      earned: done.reduce((s, r) => s + r.earned, 0),
      possible: done.reduce((s, r) => s + r.points, 0),
      skipped: done.length === 0,
    };
  });
  const fixes = results
    .filter((r) => !r.skipped && r.earned < r.points)
    .sort((a, b) => b.points - b.earned - (a.points - a.earned));
  return { score, earned, possible, partial: possible < TOTAL, grade: grade(score), categories, results, fixes };
}

// Exposed for tests and for the API gatherer.
export const _internal = { median, hours, MAINTAINER, GFI, HELP };
