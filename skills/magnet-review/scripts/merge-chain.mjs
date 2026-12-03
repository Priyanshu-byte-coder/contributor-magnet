#!/usr/bin/env node
// Merge a list of approved PRs one by one on a repo that requires branches to be up to date.
//
//   node merge-chain.mjs 101 104 107 --dry-run                  show the plan, change nothing
//   node merge-chain.mjs 101 104 107 [--repo owner/name] [--check "<required check name>"] [--method squash]
//
// For each PR: update the branch if it's behind, approve first-timer CI runs that GitHub held
// (only when the PR doesn't touch .github/), wait for CI on the NEW head commit, re-approve
// (updates dismiss stale approvals), then merge. Prints MERGED or SKIP with the reason.
// Without --check it waits for every check run on the head commit to finish green.
// If no CI starts within 3 minutes (common after updating a fork PR), it closes and reopens the
// PR once to trigger it. A --check name that matches no run on the commit stops that PR early.
//
// On busy repos every merge puts the rest of the queue behind main, and doing the
// update → wait → re-approve → merge loop by hand eats hours.

import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const USAGE = `Usage: node merge-chain.mjs <pr> [<pr> ...] [--repo owner/name] [--check "<required check name>"] [--method squash|merge|rebase] [--timeout minutes] [--dry-run]
--dry-run prints what it would do for each PR and changes nothing.`;
const OPTIONS = ['--repo', '--check', '--method', '--timeout'];
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
for (let i = 0; i < args.length; i++) {
  if (OPTIONS.includes(args[i])) i++;
  else if (args[i] !== '--dry-run' && !/^\d+$/.test(args[i])) {
    console.error(`Unknown argument: ${args[i]}\n${USAGE}`);
    process.exit(2);
  }
}
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const prs = args.filter((a, i) => /^\d+$/.test(a) && !OPTIONS.includes(args[i - 1])).map(Number);
if (!prs.length) {
  console.error(USAGE);
  process.exit(2);
}
const DRY = args.includes('--dry-run');
const CHECK = opt('--check');
const METHOD = opt('--method') || 'squash';
const TIMEOUT = Number(opt('--timeout') || 30) * 60_000;

const gh = (argv) => {
  try {
    return { ok: true, out: execFileSync('gh', argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
  } catch (e) {
    return { ok: false, out: `${e.stdout || ''}${e.stderr || ''}` };
  }
};
const repo = opt('--repo') || gh(['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner']).out.trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const view = (n) => JSON.parse(gh(['pr', 'view', String(n), '-R', repo, '--json', 'headRefOid,state,baseRefName,files']).out);

async function waitForCI(n, sha, touchesWorkflows) {
  const start = Date.now();
  let kicked = false;
  while (Date.now() - start < TIMEOUT) {
    const held = gh(['api', `repos/${repo}/actions/runs?status=action_required&head_sha=${sha}`, '--jq', '.workflow_runs[].id']).out.split(/\s+/).filter(Boolean);
    if (held.length) {
      if (touchesWorkflows) return 'held, and the PR edits .github/ (review and approve the run by hand)';
      for (const id of held) gh(['api', '-X', 'POST', `repos/${repo}/actions/runs/${id}/approve`]);
    }
    const res = gh(['api', `repos/${repo}/commits/${sha}/check-runs?per_page=100`, '--jq', '[.check_runs[] | {n: .name, s: .status, c: .conclusion}]']);
    const all = res.ok ? JSON.parse(res.out || '[]') : [];
    const runs = CHECK ? all.filter((r) => r.n === CHECK) : all;
    if (runs.length && runs.every((r) => r.s === 'completed')) {
      const bad = runs.filter((r) => !['success', 'skipped', 'neutral'].includes(r.c));
      return bad.length ? `CI ${bad.map((r) => r.c).join(', ')}` : 'success';
    }
    // A misspelled --check never matches: stop instead of waiting out the timeout.
    if (CHECK && !runs.length && all.length && all.every((r) => r.s === 'completed')) {
      return `no check named "${CHECK}" (this commit has: ${[...new Set(all.map((r) => r.n))].join(', ')})`;
    }
    // Workflows sometimes never start after an update on a fork PR; closing and reopening kicks them.
    // Only when the commit has no check runs at all and none are held for approval.
    if (!kicked && Date.now() - start > 180_000 && !all.length && !held.length) {
      console.log(`#${n} no CI started after 3 minutes; closing and reopening the PR to trigger it`);
      gh(['pr', 'close', String(n), '-R', repo]);
      gh(['pr', 'reopen', String(n), '-R', repo]);
      kicked = true;
    }
    await sleep(20_000);
  }
  return 'timed out waiting for CI';
}

if (DRY) console.log('Dry run: nothing will be updated, approved or merged.\n');

for (const n of prs) {
  let pr = view(n);
  if (pr.state !== 'OPEN') {
    console.log(`#${n} SKIP not open (${pr.state})`);
    continue;
  }
  const touchesWorkflows = pr.files.some((f) => f.path.startsWith('.github/'));
  const behind = Number(gh(['api', `repos/${repo}/compare/${pr.baseRefName}...${pr.headRefOid}`, '--jq', '.behind_by']).out.trim() || 0);
  if (DRY) {
    const steps = [behind > 0 ? `update branch (${behind} behind)` : 'up to date', touchesWorkflows ? 'edits .github/ (held CI runs need you)' : null, 'wait for CI', behind > 0 ? 're-approve' : null, `merge (--${METHOD})`].filter(Boolean);
    console.log(`#${n} would: ${steps.join(' → ')}`);
    continue;
  }
  if (behind > 0) {
    const up = gh(['pr', 'update-branch', String(n), '-R', repo]);
    if (!up.ok) {
      console.log(`#${n} SKIP update failed: ${up.out.trim().split('\n').pop()}`);
      continue;
    }
    for (let i = 0; i < 30; i++) {
      await sleep(4000);
      const next = view(n);
      if (next.headRefOid !== pr.headRefOid) { pr = next; break; }
    }
  }
  const ci = await waitForCI(n, pr.headRefOid, touchesWorkflows);
  if (ci !== 'success') {
    console.log(`#${n} SKIP ${ci} (${pr.headRefOid.slice(0, 8)})`);
    continue;
  }
  // Updating the branch dismisses stale approvals on repos that require them.
  if (behind > 0) gh(['pr', 'review', String(n), '-R', repo, '--approve', '--body', 'Re-approving after the update.']);
  const merged = gh(['pr', 'merge', String(n), '-R', repo, `--${METHOD}`]);
  const state = view(n).state;
  console.log(state === 'MERGED' ? `#${n} MERGED` : `#${n} SKIP merge failed: ${merged.out.trim().split('\n').pop()}`);
}
