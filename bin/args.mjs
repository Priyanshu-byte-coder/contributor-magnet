import { existsSync } from 'node:fs';

export const COMMANDS = {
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

const AUDIT_VALUE_FLAGS = new Set(['--repo', '--out', '--name', '--sample', '--theme']);
const REPO_SLUG_RE = /^[\w.-]+\/[\w.-]+$/;

// Rewrite a positional owner/name argument to --repo owner/name while skipping
// values belonging to flags that take an argument.
export function normalizeAuditArgs(rest, pathExists = existsSync) {
  const out = [...rest];
  for (let i = 0; i < out.length; i++) {
    const arg = out[i];
    if (AUDIT_VALUE_FLAGS.has(arg)) {
      i++;
      continue;
    }
    if (arg.startsWith('-')) continue;
    if (REPO_SLUG_RE.test(arg) && !pathExists(arg)) {
      out.splice(i, 1, '--repo', arg);
    }
    break;
  }
  return out;
}
