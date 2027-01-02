import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/magnet-review/scripts/pr-queue.mjs', import.meta.url));
const preload = new URL('./fixtures/pr-queue-gh.mjs', import.meta.url).href;

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'cm-pr-queue-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return {
    root,
    run: (...args) => spawnSync(process.execPath, ['--import', preload, script, ...args], { cwd: root, encoding: 'utf8' }),
  };
}

test('pr-queue: help documents --out', (t) => {
  const { run } = setup(t);
  const result = run('--help');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /\[--out file\]/);
});

test('pr-queue: --out writes the same summary and Markdown table while preserving console output', (t) => {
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
