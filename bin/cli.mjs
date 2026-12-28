#!/usr/bin/env node
// npx contributor-magnet <command> [args]
// A thin launcher: each command runs one of the skill scripts with the same arguments.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../skills/', import.meta.url);
const COMMANDS = {
  audit: ['magnet-audit/scripts/audit.mjs', 'Score a repo out of 100 (local path or owner/name)'],
  scaffold: ['magnet-setup/scripts/scaffold.mjs', 'Write CONTRIBUTING, issue forms, PR template, CoC'],
  labels: ['magnet-setup/scripts/labels.mjs', 'Create or align labels (dry run until --apply)'],
  bots: ['magnet-bots/scripts/install.mjs', 'Install the contributor bot workflows'],
  'bots-policy': ['magnet-bots/scripts/policy.mjs', 'Allow the PR bots on a public repo (dry run until --apply)'],
  scan: ['magnet-issues/scripts/scan.mjs', 'Find good-first-issue candidates in the code'],
  'file-issues': ['magnet-issues/scripts/file-issues.mjs', 'File issues from a JSON list'],
  'pr-queue': ['magnet-review/scripts/pr-queue.mjs', 'Open PRs sorted by what to review first'],
  'merge-chain': ['magnet-review/scripts/merge-chain.mjs', 'Update, wait for CI and merge PRs in order'],
  calendar: ['magnet-programs/scripts/calendar.mjs', 'Rebuild or check the program calendar (programs.ics, programs.md)'],
};

const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const usage = `contributor-magnet ${version}

Usage:
  npx contributor-magnet owner/name          score any public GitHub repo
  npx contributor-magnet <command> [args]

Commands:
${Object.entries(COMMANDS).map(([c, [, d]]) => `  ${c.padEnd(13)}${d}`).join('\n')}

Run "npx contributor-magnet <command> --help" for a command's options.
The full skills for Claude Code, Codex and other agents: https://github.com/Priyanshu-byte-coder/contributor-magnet`;

let [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === '-h' || cmd === '--help') {
  console.log(usage);
  process.exit(cmd ? 0 : 1);
}
if (cmd === '-v' || cmd === '--version') {
  console.log(version);
  process.exit(0);
}

// Shortcuts: `npx contributor-magnet owner/name` and `npx contributor-magnet .` both mean audit.
if (!COMMANDS[cmd]) {
  if (cmd.startsWith('-') || cmd === '.' || existsSync(cmd) || /^[\w.-]+\/[\w.-]+$/.test(cmd)) {
    rest = [cmd, ...rest];
    cmd = 'audit';
  } else {
    console.error(`Unknown command "${cmd}".\n\n${usage}`);
    process.exit(2);
  }
}

// audit takes owner/name as a bare argument too, unless a folder by that name exists here.
if (cmd === 'audit') {
  const i = rest.findIndex((a) => !a.startsWith('-'));
  const prev = rest[i - 1];
  const takesValue = ['--repo', '--out', '--name', '--sample'].includes(prev);
  if (i >= 0 && !takesValue && /^[\w.-]+\/[\w.-]+$/.test(rest[i]) && !existsSync(rest[i])) {
    rest.splice(i, 1, '--repo', rest[i]);
  }
}

const script = fileURLToPath(new URL(COMMANDS[cmd][0], root));
const { status, error } = spawnSync(process.execPath, [script, ...rest], { stdio: 'inherit' });
if (error) {
  console.error(error.message);
  process.exit(1);
}
process.exit(status ?? 1);
