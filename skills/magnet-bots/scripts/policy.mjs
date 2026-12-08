#!/usr/bin/env node
// Allow the contributor-magnet PR bots to run on a public repo.
//
// Since 2 December 2026 GitHub blocks `pull_request_target` on public repositories unless an
// Actions policy allows it. Without one, welcome, merged-thanks, pr-labels, pr-hygiene and
// program trackers fail with "startup_failure" on every pull request. This builds a repo policy
// that allows `pull_request_target` (plus the other events those files use) for those files only.
//
//   node policy.mjs [--target dir]                 show the policy, change nothing
//   node policy.mjs [--target dir] --apply         create or update it (needs gh, repo admin)
//   node policy.mjs --repo owner/name --apply      when the checkout's remote isn't the repo
//   node policy.mjs --json                         print the request body only
//
// The files are read from <target>/.github/workflows, so run it after the workflows are merged
// (or at least installed) under their final names.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const USAGE = `Usage: node policy.mjs [--target dir] [--repo owner/name] [--apply] [--json]
Builds a GitHub Actions policy that allows pull_request_target for the magnet-*.yml PR bots.
Without --apply it only prints what it would do.`;
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
for (let i = 0; i < args.length; i++) {
  if (['--target', '--repo'].includes(args[i])) i++;
  else if (!['--apply', '--json'].includes(args[i])) {
    console.error(`Unknown argument: ${args[i]}\n${USAGE}`);
    process.exit(2);
  }
}
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const target = resolve(opt('--target') || '.');
const NAME = 'contributor-magnet: allow pull_request_target for PR bots';
const API = ['-H', 'Accept: application/vnd.github+json', '-H', 'X-GitHub-Api-Version: 2026-03-10'];

// Top-level trigger names from a workflow's `on:` (block, list or single-event form).
function triggers(yaml) {
  const lines = yaml.split(/\r?\n/);
  const i = lines.findIndex((l) => /^(on|"on"|'on'):/.test(l));
  if (i < 0) return [];
  const inline = lines[i].replace(/^[^:]+:\s*/, '').replace(/#.*/, '').trim();
  if (inline) return inline.replace(/[[\]]/g, '').split(',').map((s) => s.trim()).filter(Boolean);
  const out = [];
  for (const l of lines.slice(i + 1)) {
    if (/^\S/.test(l)) break;
    const m = l.match(/^ {2}([a-z_]+):?\s*(#.*)?$/) || l.match(/^ {2}- ([a-z_]+)\s*$/);
    if (m) out.push(m[1]);
  }
  return out;
}

const dir = join(target, '.github', 'workflows');
if (!existsSync(dir)) {
  console.error(`No ${dir}. Install the bots first (install.mjs), or pass --target <repo>.`);
  process.exit(1);
}
const files = readdirSync(dir)
  .filter((f) => /^magnet-.*\.ya?ml$/.test(f))
  .sort()
  .map((f) => ({ path: `.github/workflows/${f}`, events: triggers(readFileSync(join(dir, f), 'utf8')) }))
  .filter((f) => f.events.includes('pull_request_target'));

if (!files.length) {
  console.log('No magnet-*.yml workflow uses pull_request_target here. Nothing to allow.');
  process.exit(0);
}

// The event rule is an allowlist for the files it targets, so it lists every event those files use,
// not only pull_request_target. Workflows not listed here keep GitHub's default rules.
const body = {
  name: NAME,
  enforcement: 'active',
  conditions: { workflow_path: { include: files.map((f) => f.path), exclude: [] } },
  rules: [{ type: 'restrict_action_events', parameters: { allowed_events: [...new Set(files.flatMap((f) => f.events))].sort() } }],
};

if (args.includes('--json')) {
  console.log(JSON.stringify(body, null, 2));
  process.exit(0);
}

const manual = (repo) => `Settings → Actions → Policies → New policy${repo ? ` (https://github.com/${repo}/settings/actions)` : ''}:
  Name:         ${NAME}
  Enforcement:  Active
  Workflows:    ${body.conditions.workflow_path.include.join(', ')}
  Restrict events, allow: ${body.rules[0].parameters.allowed_events.join(', ')}`;

console.log(`These workflows run on pull_request_target, which GitHub blocks on public repos without a policy:\n${files.map((f) => `  ${f.path}  (${f.events.join(', ')})`).join('\n')}\n`);

if (!args.includes('--apply')) {
  console.log(`Dry run. With --apply this creates or updates the repo policy "${NAME}":\n${JSON.stringify(body, null, 2)}\n\nOr add it by hand: ${manual(opt('--repo'))}`);
  process.exit(0);
}

const gh = (argv, input) =>
  execFileSync('gh', argv, { cwd: target, encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
let repo = opt('--repo');
try {
  repo ||= gh(['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner']).trim();
  const visibility = gh(['api', `repos/${repo}`, '-q', '.visibility']).trim();
  if (visibility !== 'public') {
    console.log(`${repo} is ${visibility}. GitHub's default block only applies to public repos, so no policy is needed.`);
    process.exit(0);
  }
  const existing = JSON.parse(gh(['api', ...API, `repos/${repo}/actions/policies?has_parents=false`])).policies || [];
  const mine = existing.find((p) => p.name === NAME);
  const out = mine
    ? gh(['api', '-X', 'PUT', ...API, `repos/${repo}/actions/policies/${mine.id}`, '--input', '-'], JSON.stringify(body))
    : gh(['api', '-X', 'POST', ...API, `repos/${repo}/actions/policies`, '--input', '-'], JSON.stringify(body));
  const saved = JSON.parse(out);
  console.log(`${mine ? 'Updated' : 'Created'} policy ${saved.id} on ${repo}: ${saved._links?.html?.href || ''}`);
  console.log('PR bots run on the next pull request. Runs that already failed at startup stay failed.');
} catch (e) {
  const msg = (e.stderr || e.message || '').toString().trim().split('\n')[0];
  console.error(`Couldn't set the policy${repo ? ` on ${repo}` : ''}: ${msg}`);
  console.error(`It needs admin rights on the repo (and an org that doesn't forbid repo policies). Add it by hand:\n${manual(repo)}`);
  process.exit(1);
}
