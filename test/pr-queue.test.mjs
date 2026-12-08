import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/magnet-review/scripts/pr-queue.mjs', import.meta.url));
const pr = {
  number: 17,
  title: 'Add a useful widget',
  author: { login: 'contributor-one', is_bot: false },
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
  isDraft: false,
  mergeable: 'MERGEABLE',
  reviewDecision: '',
  statusCheckRollup: [],
  labels: [],
  additions: 3,
  deletions: 1,
  body: '',
  headRefOid: 'abc123',
  comments: [],
  reviews: [],
  latestReviews: [],
};

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'cm-pr-queue-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const bin = join(root, 'bin');
  mkdirSync(bin);
  const gh = join(bin, 'gh');
  const fixture = JSON.stringify([pr]);
  writeFileSync(gh, `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args[0] === 'pr' && args[1] === 'list') {
  process.stdout.write(${JSON.stringify(fixture)});
} else if (args[0] === 'api' && args[1].includes('/collaborators?')) {
  process.stdout.write('');
} else if (args[0] === 'api' && args[1].includes('/actions/runs?')) {
  process.stdout.write('0\\n');
} else {
  console.error('Unexpected gh command:', args.join(' '));
  process.exit(2);
}
`);
  chmodSync(gh, 0o755);
  const env = { ...process.env, PATH: `${bin}${delimiter}${process.env.PATH || ''}` };
  return {
    root,
    run: (...args) => spawnSync(process.execPath, [script, ...args], { cwd: root, env, encoding: 'utf8' }),
  };
}

test('pr-queue: help documents --out', (t) => {
  const { run } = setup(t);
  const result = run('--help');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\[--out file\]/);
});

test('pr-queue: --out writes the same summary and Markdown table while preserving console output', {
  skip: process.platform === 'win32' && 'Fake gh shebang script is not executable on Windows',
}, (t) => {
  const { root, run } = setup(t);
  const defaultResult = run('--repo', 'acme/widgets');
  assert.equal(defaultResult.status, 0, defaultResult.stderr);
  assert.match(defaultResult.stdout, /acme\/widgets: 1 open PRs, 1 outside PRs waiting on you/);
  assert.match(defaultResult.stdout, /\| #17 Add a useful widget \| @contributor-one \|/);

  const outputPath = join(root, 'queue.md');
  const outputResult = run('--repo', 'acme/widgets', '--out', outputPath);
  assert.equal(outputResult.status, 0, outputResult.stderr);
  assert.equal(outputResult.stdout, defaultResult.stdout);
  assert.equal(readFileSync(outputPath, 'utf8'), defaultResult.stdout);
});

test('pr-queue: --out requires a file path', (t) => {
  const { run } = setup(t);
  const result = run('--out');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /--out needs a file path/);
});
