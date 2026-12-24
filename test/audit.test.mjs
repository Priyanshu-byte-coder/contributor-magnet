import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { runChecks, CHECKS, CATEGORIES, TOTAL } from '../skills/magnet-audit/scripts/checks.mjs';
import { localFiles } from '../skills/magnet-audit/scripts/files.mjs';
import { renderCard, badgeMarkdown } from '../skills/magnet-audit/scripts/card.mjs';

const quiet = fileURLToPath(new URL('../examples/quiet-repo', import.meta.url));

// In-memory file provider for precise scenarios.
const mem = (map) => ({ list: () => Object.keys(map), read: (p) => map[p] ?? null });

const LONG = 'x'.repeat(1600);

test('points add up to 100 and every category is covered', () => {
  assert.equal(TOTAL, 100);
  for (const cat of CATEGORIES) {
    const sum = CHECKS.filter((c) => c.category === cat.id).reduce((s, c) => s + c.points, 0);
    assert.equal(sum, cat.points, `${cat.id} sums to ${sum}`);
  }
  for (const c of CHECKS) assert.ok(c.fix && c.skill.startsWith('magnet-'), `${c.id} needs a fix and a skill`);
});

test('the quiet example scores low offline and skips GitHub-only checks', () => {
  const report = runChecks({ files: localFiles(quiet), api: null });
  assert.ok(report.score < 25, `quiet repo scored ${report.score}`);
  assert.ok(report.partial);
  assert.ok(report.results.find((r) => r.id === 'gfi-count').skipped);
  assert.equal(report.fixes[0].points - report.fixes[0].earned >= report.fixes.at(-1).points - report.fixes.at(-1).earned, true);
});

test('a well set up repo scores high on file checks', () => {
  const files = mem({
    'README.md': `# Thing\n![demo](docs/demo.gif)\nLive demo: https://thing.dev\n## Contributing\nSee CONTRIBUTING.md and good first issues.\ncontrib.rocks\n${LONG}`,
    LICENSE: 'MIT',
    'CONTRIBUTING.md': `## Setup\n\`\`\`bash\ngit clone x\npnpm install\npnpm dev:demo\n\`\`\`\n## AI policy\nAI tools are allowed.\nDiscussions: https://github.com/o/r/discussions\n${LONG}`,
    'CODE_OF_CONDUCT.md': 'be kind',
    'SECURITY.md': 'report privately',
    '.github/ISSUE_TEMPLATE/bug.yml': 'name: Bug',
    '.github/ISSUE_TEMPLATE/feature.yml': 'name: Feature',
    '.github/ISSUE_TEMPLATE/config.yml': 'blank_issues_enabled: false',
    '.github/pull_request_template.md': 'Closes #',
    '.github/FUNDING.yml': 'github: me',
    'GOVERNANCE.md': 'How contributors become maintainers.',
    '.devcontainer/devcontainer.json': '{}',
    '.env.example': 'TOKEN=',
    'package.json': '{"scripts":{"dev:demo":"x"}}',
    '.github/workflows/ci.yml': 'on:\n  pull_request:\njobs:\n  t:\n    runs-on: ubuntu-latest',
    '.github/workflows/magnet-claim.yml': 'on:\n  issue_comment:\n# addAssignees',
    '.github/workflows/magnet-unassign-idle.yml': 'on:\n  schedule:\n# removeAssignees',
    '.github/workflows/magnet-welcome.yml': 'on:\n  issues:\n  pull_request_target:\n# welcome first-timers',
    '.github/workflows/magnet-pr-labels.yml': 'on:\n  pull_request_target:\n# addLabels',
    '.github/workflows/magnet-stale.yml': 'uses: actions/stale@v11',
  });
  const report = runChecks({ files, api: null });
  assert.equal(report.score, 100, JSON.stringify(report.fixes.map((f) => [f.id, f.detail])));
});

test('GitHub data checks: label look-alikes, hoarded issues, slow responses', () => {
  const issue = (n, assigned, body = '') => ({ number: n, assignees: assigned ? [{ login: 'x' }] : [], body });
  const api = {
    meta: { description: 'd', topics: ['a', 'b', 'c'], homepage: '', license: { spdx_id: 'MIT' }, has_discussions: false },
    labels: [{ name: 'good-first-issue' }, { name: 'good first issue' }, { name: 'help wanted' }],
    gfi: [issue(1, true), issue(2, true), issue(3, true), issue(4, false, `Start in \`src/app.ts\`.\n- [ ] done\n${'y'.repeat(300)}`)],
    helpWanted: [],
    response: { samples: 10, medianHours: 200 },
    merge: { samples: 10, medianHours: 24 },
    prs: { open: 10, stale: 6 },
  };
  const byId = Object.fromEntries(runChecks({ files: mem({}), api }).results.map((r) => [r.id, r]));
  assert.equal(byId['label-names'].earned, 0);
  assert.match(byId['label-names'].detail, /good-first-issue/);
  assert.equal(byId['gfi-free'].earned, 0); // 1 of 4 free
  assert.equal(byId['gfi-count'].earned, 4);
  assert.equal(byId['first-response'].earned, 0); // over a week
  assert.equal(byId['merge-time'].earned, 4);
  assert.equal(byId['stale-prs'].earned, 0); // 60% stale
  assert.equal(byId['gfi-quality'].earned, 1);

  // Big repos: the label list is capped, and namespaced schemes like "E-help-wanted" aren't typos.
  const big = { ...api, labels: [{ name: 'E-help-wanted' }, { name: 'E-easy' }], helpWanted: [issue(9, false)] };
  const bigIds = Object.fromEntries(runChecks({ files: mem({}), api: big }).results.map((r) => [r.id, r]));
  assert.equal(bigIds['label-names'].earned, 2, bigIds['label-names'].detail);
});

test('card and badge render', () => {
  const report = runChecks({ files: localFiles(quiet), api: null });
  const svg = renderCard({ name: 'o/<r>', report });
  assert.match(svg, /^<svg/);
  assert.match(svg, /o\/&lt;r&gt;/);
  assert.match(badgeMarkdown(87, { color: '3fb950' }), /87%2F100-3fb950/);
  const partial = badgeMarkdown(100, { color: '2ea043' }, { partial: true });
  assert.match(partial, /files%20only/);
  const imageUrl = partial.slice(partial.indexOf('](') + 2, partial.indexOf(')]('));
  assert.doesNotMatch(imageUrl, /[()]/, 'badge URL must not contain raw parentheses');
  // Dark is the default; --theme light swaps background and text colours, same layout.
  assert.match(svg, /fill="#0d1117"/);
  const light = renderCard({ name: 'o/r', report, theme: 'light' });
  assert.match(light, /^<svg/);
  assert.match(light, /fill="#ffffff"/);
  assert.match(light, /fill: #1f2328/);
  assert.doesNotMatch(light, /#0d1117/);
});

test('the finished example scores 100 on file checks', () => {
  const done = fileURLToPath(new URL('../examples/magnet-repo', import.meta.url));
  const report = runChecks({ files: localFiles(done), api: null });
  assert.equal(report.score, 100, JSON.stringify(report.fixes.map((f) => [f.id, f.detail])));
});

test('the Python example gains a runnable quickstart and documented environment', () => {
  const audit = (name) => {
    const path = fileURLToPath(new URL(`../examples/python-${name}`, import.meta.url));
    return runChecks({ files: localFiles(path), api: null });
  };
  const before = audit('quiet');
  const after = audit('magnet');
  assert.equal(after.score, 100, JSON.stringify(after.fixes.map((f) => [f.id, f.detail])));
  for (const id of ['quickstart', 'env-example']) {
    assert.equal(before.results.find((r) => r.id === id).earned, 0);
    const check = after.results.find((r) => r.id === id);
    assert.equal(check.earned, check.points);
  }
});

test('a subfolder of a checkout does not borrow the parent repo from git remote', async () => {
  const { repoFromGitRemote } = await import('../skills/magnet-audit/scripts/github.mjs');
  assert.equal(repoFromGitRemote(quiet), null);
});

test('governance check: GOVERNANCE.md or a maintainer ladder in CONTRIBUTING', () => {
  const byId = (map) => Object.fromEntries(runChecks({ files: mem(map), api: null }).results.map((r) => [r.id, r]));
  assert.equal(byId({ 'GOVERNANCE.md': 'roles' }).governance.earned, 1);
  assert.equal(byId({ 'docs/GOVERNANCE.md': 'roles' }).governance.earned, 1);
  assert.equal(byId({ 'CONTRIBUTING.md': '## Becoming a maintainer\nReview PRs for a while.' }).governance.earned, 1);
  assert.equal(byId({ 'CONTRIBUTING.md': 'A maintainer reviews within 3 days.' }).governance.earned, 0);
  assert.equal(byId({}).governance.earned, 0);
});
