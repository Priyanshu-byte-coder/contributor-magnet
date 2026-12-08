#!/usr/bin/env node
// Install the contributor-magnet workflows into a repo.
//
//   node install.mjs                          core set into ./.github/workflows
//   node install.mjs --target ../app
//   node install.mjs --only claim,welcome     pick bots by short name
//   node install.mjs --all                    core set + monthly shoutout
//   node install.mjs --list                   show what's available
//   node install.mjs --program swoc --program-name "Social Winter of Code 2027" \
//       --program-url https://www.swoc.in --end 2027-03-31 [--points 2,5,11]
//                                             add a program tracker (one file per program)
//
// Never overwrites an existing file unless you pass --force.

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TPL = join(here, '..', 'templates', 'workflows');
const args = process.argv.slice(2);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const target = resolve(opt('--target') || '.');
const force = args.includes('--force');

const BOTS = {
  claim: 'Comment /assign or ask in plain words to get assigned; per-person cap; /unassign',
  'unassign-idle': 'Reminder at day 5, unassign at day 7 without a PR or update',
  welcome: 'Greets first issues and first PRs',
  'merged-thanks': 'Thanks on merge, first-merge celebration, next-issue links, one star ask',
  stale: 'Closes abandoned issues and PRs waiting on authors, never PRs waiting on you',
  duplicates: 'Comments with likely duplicate issues (never closes)',
  'pr-labels': 'Labels PRs by type, area, size and first-timer status',
  'pr-hygiene': 'Asks for a linked issue; warns when the issue belongs to someone else',
  'issue-level': 'Turns the Task form difficulty into level labels',
  shoutout: 'Monthly issue with last month\'s contributors and a ready-to-post shoutout',
  program: 'Tracks PRs for a program like GSSoC, SWoC or WOCS (use --program)',
};
const CORE = ['claim', 'unassign-idle', 'welcome', 'merged-thanks', 'stale', 'duplicates', 'pr-labels', 'pr-hygiene', 'issue-level'];

const USAGE = `Usage: node install.mjs [--target dir] [--only a,b] [--all] [--list] [--force]
       node install.mjs --program label --program-name "Name" [--program-url url] [--end YYYY-MM-DD] [--points 2,5,11] [--levels "l1,l2,l3"]
Writes workflows into <target>/.github/workflows. Never overwrites without --force.`;
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
const OPTIONS = ['--target', '--only', '--program', '--program-name', '--program-url', '--end', '--points', '--levels'];
for (let i = 0; i < args.length; i++) {
  if (OPTIONS.includes(args[i])) i++;
  else if (!['--all', '--list', '--force'].includes(args[i])) {
    console.error(`Unknown argument: ${args[i]}\n${USAGE}`);
    process.exit(2);
  }
}

if (args.includes('--list')) {
  for (const [k, v] of Object.entries(BOTS)) console.log(`${CORE.includes(k) ? '*' : ' '} ${k.padEnd(14)} ${v}`);
  console.log('\n* = installed by default');
  process.exit(0);
}

const outDir = join(target, '.github', 'workflows');
mkdirSync(outDir, { recursive: true });
const done = [];
const kept = [];

const put = (name, text) => {
  const dst = join(outDir, name);
  if (existsSync(dst) && !force) return kept.push(name);
  writeFileSync(dst, text);
  done.push(name);
};

const program = opt('--program');
let chosen = opt('--only') ? opt('--only').split(',').map((s) => s.trim()) : args.includes('--all') ? [...CORE, 'shoutout'] : program ? [] : CORE;
for (const name of chosen) {
  if (!BOTS[name] || name === 'program') {
    console.error(`Unknown bot "${name}". Run with --list.`);
    process.exit(2);
  }
  put(`magnet-${name}.yml`, readFileSync(join(TPL, `magnet-${name}.yml`), 'utf8'));
}

if (program) {
  const label = program.toLowerCase().replace(/[^a-z0-9-]/g, '');
  const name = opt('--program-name') || label.toUpperCase();
  const end = opt('--end') ? `${opt('--end')}T23:59:59Z` : null;
  let text = readFileSync(join(TPL, 'magnet-program.yml'), 'utf8')
    .replaceAll('PROGRAM_LABEL_HERE', label)
    .replace(/name: Program labels/, `name: Program labels (${name})`)
    .replace(/PROGRAM: ".*?"/, `PROGRAM: "${name}"`)
    .replace(/CHECKBOX: ".*?"/, `CHECKBOX: "I am taking part in ${name}"`);
  if (opt('--program-url')) text = text.replace(/PROGRAM_URL: ".*?"/, `PROGRAM_URL: "${opt('--program-url')}"`);
  if (end) text = text.replace(/END: ".*?"/, `END: "${end}"`);
  if (opt('--points')) text = text.replace(/POINTS: ""/, `POINTS: "${opt('--points')}"`);
  if (opt('--levels')) text = text.replace(/LEVELS: ".*?"/, `LEVELS: "${opt('--levels')}"`);
  put(`magnet-program-${label}.yml`, text);
  if (!end) console.log('Note: pass --end YYYY-MM-DD so the tracker switches itself off after the program.');
  console.log(`\nAdd this line to your PR template so participants can opt in:\n  - [ ] I am taking part in ${name}\n`);
}

if (done.length) console.log(`Installed into ${outDir}:\n${done.map((f) => `  ${f}`).join('\n')}`);
if (kept.length) console.log(`Already there, left alone (use --force to replace):\n${kept.map((f) => `  ${f}`).join('\n')}`);
const existing = readdirSync(outDir).filter((f) => !f.startsWith('magnet-'));
if (existing.length) console.log(`\nYour other workflows: ${existing.join(', ')}. Check none of them already does the same job (two claim bots will fight).`);
console.log('\nNext: edit the env: block at the top of each file (limits, label names), commit, push. They run from the default branch.');
const prt = [...done, ...kept].filter((f) => readFileSync(join(outDir, f), 'utf8').includes('pull_request_target'));
if (prt.length) {
  console.log(`\nPublic repo? GitHub blocks pull_request_target there unless an Actions policy allows it, so ${prt.join(', ')} would fail at startup on every PR.`);
  console.log(`Allow them once (dry run first, needs repo admin):\n  npx contributor-magnet bots-policy --target ${target} --apply`);
}
