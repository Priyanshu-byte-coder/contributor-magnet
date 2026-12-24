#!/usr/bin/env node
// The review queue: every open PR with what it's waiting on, sorted so the people who have
// waited longest on *you* come first.
//
//   node pr-queue.mjs [--repo owner/name] [--json] [--out file]
//
// Per PR: author (and whether it's their first PR), age, who it's waiting on, CI state
// (including first-timer runs held for approval), conflicts, linked issue and whether the
// author is assigned to it, size, and other PRs that claim the same issue.

import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const USAGE = "Usage:\n  node pr-queue.mjs [--repo owner/name] [--json] [--out file]";
const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
const OPTIONS = new Set(['--repo', '--out', '--json']);
for (const arg of args) {
  if (arg.startsWith('--') && !OPTIONS.has(arg)) {
    console.error(`Unknown argument: ${arg}`);
    console.error(USAGE);
    process.exit(2);
  }
}
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const out = opt('--out');
if (args.includes('--out') && (!out || out.startsWith('--'))) {
  console.error('Error: --out needs a file path');
  process.exit(2);
}
const gh = (argv) => execFileSync('gh', argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
const repo = opt('--repo') || gh(['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner']).trim();
const DAY = 864e5;
const now = Date.now();

const prs = JSON.parse(
  gh(['pr', 'list', '-R', repo, '--state', 'open', '--limit', '200', '--json',
    'number,title,author,createdAt,updatedAt,isDraft,mergeable,reviewDecision,statusCheckRollup,labels,additions,deletions,body,headRefOid,comments,reviews,latestReviews']),
);
const team = new Set(
  gh(['api', `repos/${repo}/collaborators?per_page=100`, '--paginate', '--jq', '.[] | select(.permissions.push) | .login'])
    .split('\n').filter(Boolean),
);

const linkedIssues = (body) => [...new Set([...(body || '').matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s*:?\s+#(\d+)/gi)].map((m) => Number(m[1])))];
const issueCache = new Map();
const issue = (n) => {
  if (!issueCache.has(n)) {
    try { issueCache.set(n, JSON.parse(gh(['api', `repos/${repo}/issues/${n}`, '--jq', '{assignees: [.assignees[].login], state, pr: (.pull_request != null)}']))); }
    catch { issueCache.set(n, null); }
  }
  return issueCache.get(n);
};

const ciState = (rollup = []) => {
  if (!rollup.length) return 'none';
  const states = rollup.map((c) => (c.conclusion || c.state || c.status || '').toUpperCase());
  if (states.some((s) => ['FAILURE', 'ERROR', 'TIMED_OUT', 'CANCELLED', 'ACTION_REQUIRED'].includes(s))) return 'failing';
  if (states.some((s) => ['PENDING', 'QUEUED', 'IN_PROGRESS', 'EXPECTED', 'WAITING', ''].includes(s))) return 'running';
  return 'green';
};

const byIssue = new Map();
for (const pr of prs) for (const n of linkedIssues(pr.body)) byIssue.set(n, [...(byIssue.get(n) || []), pr.number]);

const rows = prs.map((pr) => {
  const author = pr.author.login;
  const isBot = pr.author.is_bot || /\[bot\]$|^app\//.test(author);
  const linked = linkedIssues(pr.body);
  const held = Number(gh(['api', `repos/${repo}/actions/runs?head_sha=${pr.headRefOid}&status=action_required`, '--jq', '.total_count']).trim() || 0);
  const ci = held ? 'held' : ciState(pr.statusCheckRollup);
  // Last human word: was it the author or the team?
  const events = [
    ...pr.comments.map((c) => ({ who: c.author?.login, at: Date.parse(c.createdAt) })),
    ...pr.reviews.map((r) => ({ who: r.author?.login, at: Date.parse(r.submittedAt) })),
  ].filter((e) => e.who && !/\[bot\]$/.test(e.who)).sort((a, b) => a.at - b.at);
  const lastTeam = [...events].reverse().find((e) => team.has(e.who));
  const lastAuthor = [...events].reverse().find((e) => e.who === author);
  let waitingOn;
  if (pr.isDraft) waitingOn = 'author (draft)';
  else if (pr.mergeable === 'CONFLICTING') waitingOn = 'author (conflicts)';
  else if (pr.reviewDecision === 'CHANGES_REQUESTED' && (!lastAuthor || (lastTeam && lastTeam.at > lastAuthor.at))) waitingOn = 'author (changes requested)';
  else if (ci === 'failing') waitingOn = 'author (CI failing)';
  else waitingOn = 'you';
  const since = waitingOn === 'you' ? Math.max(Date.parse(pr.createdAt), lastAuthor?.at || 0) : (lastTeam?.at || Date.parse(pr.updatedAt));
  const assignedElsewhere = linked.filter((n) => {
    const i = issue(n);
    return i && !i.pr && i.assignees.length && !i.assignees.includes(author);
  });
  return {
    number: pr.number,
    title: pr.title,
    author,
    team: team.has(author),
    bot: isBot,
    firstTimer: pr.labels.some((l) => /first[- ]time/i.test(l.name)),
    ageDays: Math.floor((now - Date.parse(pr.createdAt)) / DAY),
    waitingOn,
    waitingDays: Math.floor((now - since) / DAY),
    ci,
    size: pr.additions + pr.deletions,
    linked,
    assignedElsewhere,
    sameIssue: linked.flatMap((n) => (byIssue.get(n) || []).filter((x) => x !== pr.number)),
  };
});

// You first, longest wait first; first-timers break ties.
const rank = (r) => (r.waitingOn === 'you' && !r.team && !r.bot ? 0 : r.waitingOn === 'you' ? 1 : 2);
rows.sort((a, b) => rank(a) - rank(b) || b.waitingDays - a.waitingDays || b.firstTimer - a.firstTimer);

if (args.includes('--json')) {
  const output = JSON.stringify(rows, null, 2);
  if (out) writeFileSync(out, `${output}\n`);
  console.log(output);
} else {
  const yours = rows.filter((r) => r.waitingOn === 'you' && !r.team);
  const lines = [
    `${repo}: ${rows.length} open PRs, ${yours.length} outside PRs waiting on you`,
    '',
    '| PR | Author | Waiting on | For | CI | Size | Issue | Flags |',
    '|---|---|---|---|---|---|---|---|',
    ...rows.map((r) => {
      const flags = [
        r.firstTimer && 'first-timer',
        r.team && 'team',
        r.bot && 'bot',
        r.ci === 'held' && 'approve CI run',
        r.assignedElsewhere.length && `issue assigned to someone else (#${r.assignedElsewhere.join(', #')})`,
        r.sameIssue.length && `same issue as #${r.sameIssue.join(', #')}`,
        !r.linked.length && !r.team && !r.bot && 'no linked issue',
        r.size > 1000 && 'huge',
      ].filter(Boolean).join(', ');
      return `| #${r.number} ${r.title.slice(0, 50)} | @${r.author} | ${r.waitingOn} | ${r.waitingDays}d | ${r.ci} | ${r.size} | ${r.linked.map((n) => `#${n}`).join(' ') || '-'} | ${flags} |`;
    }),
  ];
  const output = lines.join('\n');
  if (out) writeFileSync(out, `${output}\n`);
  console.log(output);
}
