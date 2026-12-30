#!/usr/bin/env node
// File a batch of issues from a JSON file, safely.
//
//   node file-issues.mjs issues.json                 dry run: shows what would be created and what's a duplicate
//   node file-issues.mjs issues.json --create        actually create them
//   node file-issues.mjs issues.json --create --repo owner/name
//
// issues.json: [{ "title": "...", "body": "...", "labels": ["good first issue", "level: beginner"] }, ...]
//
// Skips any issue whose title matches an existing open or closed issue (normalized, or 80%+ word
// overlap), waits 2 seconds between creations (GitHub's secondary rate limits punish bursts),
// and refuses bodies that are too thin to be a good contributor issue.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const USAGE = "Usage:\n  node file-issues.mjs issues.json                 dry run: shows what would be created and what's a duplicate\n  node file-issues.mjs issues.json --create        actually create them\n  node file-issues.mjs issues.json --create --repo owner/name";
const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
const OPTIONS = new Set(['--create', '--repo']);
for (const arg of args) {
  if (arg.startsWith('--') && !OPTIONS.has(arg)) {
    console.error(`Unknown argument: ${arg}`);
    console.error(USAGE);
    process.exit(2);
  }
}
const repoIdx = args.indexOf('--repo');
const repoArg = repoIdx !== -1 ? args[repoIdx + 1] : null;
if (repoIdx !== -1 && (!repoArg || repoArg.startsWith('-'))) {
  console.error('Missing value for --repo');
  console.error(USAGE);
  process.exit(2);
}
const file = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--repo');
const CREATE = args.includes('--create');
if (!file) {
  console.error(USAGE);
  process.exit(2);
}

const gh = (argv, input) => execFileSync('gh', argv, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
const repo = repoArg || gh(['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner']).trim();
const issues = JSON.parse(readFileSync(file, 'utf8'));

const norm = (t) => t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
const words = (t) => new Set(norm(t).split(' ').filter((w) => w.length > 2));
const dice = (a, b) => (2 * [...a].filter((w) => b.has(w)).length) / (a.size + b.size || 1);

// One JSON value per line: safe to split, unlike joining paginated arrays.
const lines = (out) => out.split('\n').filter(Boolean).map((l) => JSON.parse(l));
const existing = lines(gh(['api', `repos/${repo}/issues?state=all&per_page=100`, '--paginate', '--jq', '.[] | select(.pull_request | not) | {number, title, state}']));
const known = existing.map((i) => ({ ...i, n: norm(i.title), w: words(i.title) }));
const labels = new Set(lines(gh(['api', `repos/${repo}/labels?per_page=100`, '--paginate', '--jq', '.[].name | tojson'])));

const problems = (it) => {
  const p = [];
  if (!it.title || it.title.length < 10) p.push('title too short');
  if (!it.body || it.body.length < 200) p.push('body under 200 chars: say what, why, where and when it is done');
  if (it.body && !/`[^`]+`|[\w-]+\/[\w./-]+\.\w+/.test(it.body)) p.push('body names no file or code to start from');
  for (const l of it.labels || []) if (!labels.has(l)) p.push(`label "${l}" doesn't exist (create it first)`);
  return p;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let created = 0;
let skipped = 0;
const batch = [];
for (const it of issues) {
  const dup = known.find((k) => k.n === norm(it.title) || dice(k.w, words(it.title)) >= 0.8) || batch.find((b) => dice(words(b.title), words(it.title)) >= 0.8);
  if (dup) {
    console.log(`SKIP duplicate: "${it.title}" ~ ${dup.number ? `#${dup.number} (${dup.state})` : 'another issue in this batch'} "${dup.title}"`);
    skipped++;
    continue;
  }
  const p = problems(it);
  if (p.length) {
    console.log(`SKIP needs work: "${it.title}": ${p.join('; ')}`);
    skipped++;
    continue;
  }
  batch.push(it);
  if (!CREATE) {
    console.log(`would create: "${it.title}" [${(it.labels || []).join(', ')}]`);
    continue;
  }
  const argv = ['api', '-X', 'POST', `repos/${repo}/issues`, '-f', `title=${it.title}`, '-F', 'body=@-'];
  for (const l of it.labels || []) argv.push('-f', `labels[]=${l}`);
  const res = JSON.parse(gh(argv, it.body));
  console.log(`created #${res.number}: ${it.title}`);
  created++;
  await sleep(2000);
}
console.log(`\n${repo}: ${CREATE ? `${created} created` : `${batch.length} ready (dry run; add --create)`}, ${skipped} skipped.`);
