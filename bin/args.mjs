import { existsSync } from 'node:fs';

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
