import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runChecks } from './skills/magnet-audit/scripts/checks.mjs';

const script = fileURLToPath(new URL('./skills/magnet-audit/scripts/audit.mjs', import.meta.url));
const marker = '<!-- contributor-magnet:offline-audit -->';

// Use the same denominators as the offline CLI. GitHub-only categories have no score.
const empty = { list: () => [], read: () => null };
const categories = runChecks({ files: empty, api: null }).categories.filter((c) => !c.skipped);

export function audit(pr, base, head, dir) {
  function measure(path, name) {
    const out = join(dir, name);
    execFileSync('node', [script, resolve(path), '--offline', '--out', out]);
    const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    return Object.fromEntries(categories.map(({ id, possible }) => {
      const result = report.categories.find((c) => c.id === id);
      if (result?.possible !== possible) throw new Error('Incomplete offline checks for ' + id);
      return [id, result.earned];
    }));
  }
  const scores = validate({
    number: pr.number, baseSha: pr.base.sha, headSha: pr.head.sha,
    base: measure(base, 'base'), head: measure(head, 'head'),
  });
  writeFileSync(join(dir, 'scores.json'), JSON.stringify(scores));
}

// Rebuild the summary from allowlisted keys at both sides of the job boundary.
export function validate(data) {
  const { number, baseSha, headSha } = data;
  const sha = (s) => typeof s === 'string' && /^[0-9a-f]{40}$/.test(s);
  if (!Number.isSafeInteger(number) || number < 1 || !sha(baseSha) || !sha(headSha)) {
    throw new Error('Invalid pull request metadata');
  }
  function points(side) {
    return Object.fromEntries(categories.map(({ id, possible }) => {
      const n = side?.[id];
      if (!Number.isInteger(n) || n < 0 || n > possible) throw new Error('Invalid score for ' + id);
      return [id, n];
    }));
  }
  return { number, baseSha, headSha, base: points(data.base), head: points(data.head) };
}

export function readSummary(dir) {
  const file = join(dir, 'scores.json');
  const info = lstatSync(file);
  if (!info.isFile() || info.size > 4096) throw new Error('Invalid audit summary file');
  return validate(JSON.parse(readFileSync(file, 'utf8')));
}

export function render({ base, head }) {
  const possible = categories.reduce((sum, c) => sum + c.possible, 0);
  const total = (side) => Math.round((categories.reduce((sum, c) => sum + side[c.id], 0) / possible) * 100);
  const before = total(base);
  const after = total(head);
  const delta = (n) => n > 0 ? '+' + n : String(n);
  return [
    marker,
    '## Contributor readiness: ' + after + '/100 (' + delta(after - before) + ')',
    '',
    'Offline file checks only. The total is scaled to 100. Category changes are in raw points.',
    '',
    '| Category | Base | Head | Change |',
    '| --- | ---: | ---: | ---: |',
    ...categories.map(({ id, title, possible }) =>
      `| ${title} | ${base[id]}/${possible} | ${head[id]}/${possible} | ${delta(head[id] - base[id])} |`),
  ].join('\n');
}

export async function publish(github, repo, run, data) {
  if (run.event !== 'pull_request' || run.conclusion !== 'success') return;
  const scores = validate(data);
  const { number, baseSha, headSha } = scores;
  if (run.head_sha !== headSha) return;
  // Fork runs can have an empty pull_requests array. Always verify the live PR too.
  if (run.pull_requests?.length && !run.pull_requests.some((p) => p.number === number)) return;
  const { issues, pulls } = github.rest;
  const { data: pr } = await pulls.get({ ...repo, pull_number: number });
  if (pr.state !== 'open' || pr.base.sha !== baseSha || pr.head.sha !== headSha ||
      !pr.head.repo || pr.head.repo.id !== run.head_repository?.id || pr.head.ref !== run.head_branch) return;

  const target = { ...repo, issue_number: number };
  const comments = await github.paginate(issues.listComments, { ...target, per_page: 100 });
  const previous = comments.find((c) => c.user?.login === 'github-actions[bot]' && c.body?.startsWith(marker));
  const body = render(scores);
  if (previous) await issues.updateComment({ ...repo, comment_id: previous.id, body });
  else await issues.createComment({ ...target, body });
}
