import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/magnet-review/scripts/merge-chain.mjs', import.meta.url));
const preload = new URL('./fixtures/merge-chain-gh.mjs', import.meta.url).href;
const dryRun = (...args) =>
  spawnSync(process.execPath, ['--import', preload, script, ...args, '--repo', 'acme/widgets', '--dry-run'], { encoding: 'utf8' });

// The preload exits with 2 on any gh command it doesn't know, so status 0 also proves nothing was changed.
test('merge-chain: --dry-run prints the plan for each PR and only reads', () => {
  const result = dryRun('1', '2', '3', '4');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.stdout.trim().split('\n'), [
    'Dry run: nothing will be updated, approved or merged.',
    '',
    '#1 would: up to date → wait for CI → merge (--squash)',
    '#2 would: update branch (3 behind) → wait for CI → re-approve → merge (--squash)',
    '#3 would: up to date → edits .github/ (held CI runs need you) → wait for CI → merge (--squash)',
    '#4 SKIP not open (CLOSED)',
  ]);
});

test('merge-chain: --dry-run shows the chosen merge method', () => {
  const result = dryRun('1', '--method', 'rebase');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^#1 would: .*merge \(--rebase\)$/m);
});

test('merge-chain: the preload stops the run on a gh command it does not know', () => {
  const result = dryRun('99');
  assert.equal(result.status, 2);
  assert.match(result.stderr, /Unexpected gh command: \["pr","view","99"/);
});
