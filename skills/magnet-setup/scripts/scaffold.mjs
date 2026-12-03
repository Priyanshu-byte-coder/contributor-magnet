#!/usr/bin/env node
// Copy the contributor docs and GitHub templates into a repo, without overwriting anything.
//
//   node scaffold.mjs                 into the current directory
//   node scaffold.mjs --target ../app
//   node scaffold.mjs --force         overwrite files that already exist (careful)
//
// Fills {{OWNER}}, {{REPO}}, {{DEFAULT_BRANCH}} and {{PROJECT}} from git and GitHub, fetches the
// Contributor Covenant from GitHub's API, then lists the {{PLACEHOLDERS}} left for you (or your
// agent) to fill from what the project actually needs.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TPL = join(here, '..', 'templates');
const args = process.argv.slice(2);
const USAGE = `Usage: node scaffold.mjs [--target dir] [--force]
Copies contributor docs and GitHub templates into the target (default: current directory). Never overwrites without --force.`;
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--target') i++;
  else if (args[i] !== '--force') {
    console.error(`Unknown argument: ${args[i]}\n${USAGE}`);
    process.exit(2);
  }
}
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const target = resolve(opt('--target') || '.');
const force = args.includes('--force');

const run = (cmd, argv) => {
  try {
    return execFileSync(cmd, argv, { cwd: target, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
};

// Repo identity from the git remote, default branch from gh when available.
const remote = run('git', ['remote', 'get-url', 'origin']);
const m = remote.match(/github\.com[/:]([^/]+)\/([^/]+?)(\.git)?$/);
const OWNER = m?.[1] || '{{OWNER}}';
const REPO = m?.[2] || basename(target);
const DEFAULT_BRANCH = run('gh', ['repo', 'view', `${OWNER}/${REPO}`, '--json', 'defaultBranchRef', '-q', '.defaultBranchRef.name']) || run('git', ['branch', '--show-current']) || 'main';

const vars = { OWNER, REPO, DEFAULT_BRANCH, PROJECT: REPO, DAYS_LIMIT: '7', MAX_OPEN: '5' };
const fill = (text) => text.replace(/\{\{(\w+)\}\}/g, (all, k) => vars[k] ?? all);

// template path -> destination in the repo
const MAP = [
  ['github/ISSUE_TEMPLATE', '.github/ISSUE_TEMPLATE'],
  ['github/pull_request_template.md', '.github/pull_request_template.md'],
  ['CONTRIBUTING.md', 'CONTRIBUTING.md'],
  ['SECURITY.md', 'SECURITY.md'],
  ['devcontainer/devcontainer.json', '.devcontainer/devcontainer.json'],
];

const expand = (src, dst) =>
  statSync(src).isDirectory() ? readdirSync(src).flatMap((f) => expand(join(src, f), join(dst, f))) : [[src, dst]];

// Existing docs in other accepted places count as present.
const alreadyHas = (dst) => {
  const name = basename(dst).toLowerCase();
  if (['contributing.md', 'security.md'].includes(name)) {
    return ['', '.github', 'docs'].some((d) => existsSync(join(target, d, basename(dst))) || existsSync(join(target, d, name)));
  }
  if (name === 'pull_request_template.md') {
    return ['.github', '', 'docs'].some((d) => existsSync(join(target, d, 'pull_request_template.md')) || existsSync(join(target, d, 'PULL_REQUEST_TEMPLATE.md'))) || existsSync(join(target, '.github/PULL_REQUEST_TEMPLATE'));
  }
  return existsSync(join(target, dst));
};

const written = [];
const skipped = [];
for (const [from, to] of MAP) {
  for (const [src, dst] of expand(join(TPL, from), to)) {
    if (!force && alreadyHas(dst)) {
      skipped.push(dst.split(sep).join('/'));
      continue;
    }
    mkdirSync(dirname(join(target, dst)), { recursive: true });
    writeFileSync(join(target, dst), fill(readFileSync(src, 'utf8')));
    written.push(dst.split(sep).join('/'));
  }
}

// Code of conduct: the Contributor Covenant, straight from GitHub.
const cocExists = ['', '.github', 'docs'].some((d) => ['CODE_OF_CONDUCT.md', 'code_of_conduct.md', 'code-of-conduct.md'].some((f) => existsSync(join(target, d, f))));
if (!cocExists || force) {
  const coc = run('gh', ['api', 'codes_of_conduct/contributor_covenant', '--jq', '.body']);
  if (coc) {
    writeFileSync(join(target, 'CODE_OF_CONDUCT.md'), coc.replace('[INSERT CONTACT METHOD]', '{{CONTACT}}') + '\n');
    written.push('CODE_OF_CONDUCT.md');
  } else {
    console.log('Could not fetch the Contributor Covenant (is `gh` logged in?). Get it from https://www.contributor-covenant.org/');
  }
} else {
  skipped.push('CODE_OF_CONDUCT.md');
}

console.log(`Repo: ${OWNER}/${REPO} (default branch ${DEFAULT_BRANCH})\n`);
if (written.length) console.log(`Wrote:\n${written.map((f) => `  ${f}`).join('\n')}\n`);
if (skipped.length) console.log(`Kept existing (compare with the template by hand):\n${skipped.map((f) => `  ${f}`).join('\n')}\n`);

const left = written
  .map((f) => [f, [...new Set(readFileSync(join(target, f), 'utf8').match(/\{\{\w+\}\}/g) || [])]])
  .filter(([, p]) => p.length);
if (left.length) {
  console.log('Placeholders to fill from the project itself:');
  for (const [f, p] of left) console.log(`  ${f}: ${p.join(' ')}`);
  console.log('\nThe PR template has a commented PROGRAM block: uncomment it when you join a program.');
}
