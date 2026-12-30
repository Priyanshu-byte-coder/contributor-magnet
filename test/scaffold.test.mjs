import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scaffold = fileURLToPath(new URL('../skills/magnet-setup/scripts/scaffold.mjs', import.meta.url));
const run = (target, ...extra) =>
  spawnSync(process.execPath, [scaffold, '--target', target, ...extra], { encoding: 'utf8' });

const EXPECTED_FILES = [
  'CONTRIBUTING.md',
  'SECURITY.md',
  '.github/pull_request_template.md',
  '.github/ISSUE_TEMPLATE/bug_report.yml',
  '.github/ISSUE_TEMPLATE/config.yml',
  '.github/ISSUE_TEMPLATE/feature_request.yml',
  '.github/ISSUE_TEMPLATE/task.yml',
  '.devcontainer/devcontainer.json',
];

test('scaffold creates expected files, never overwrites without --force, and replaces with --force', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'magnet-scaffold-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const first = run(dir);
  assert.equal(first.status, 0, first.stderr);
  for (const rel of EXPECTED_FILES) {
    const file = join(dir, rel);
    assert.equal(existsSync(file), true, `expected ${rel} to be created`);
    assert.ok(readFileSync(file).length > 0, `expected ${rel} to be non-empty`);
  }
  const templateContributing = readFileSync(join(dir, 'CONTRIBUTING.md'));

  // Replace CONTRIBUTING.md with hand-written content and verify a rerun leaves it untouched.
  const custom = Buffer.from('# Custom contributing guide\r\nKeep me intact.\n');
  const contributingPath = join(dir, 'CONTRIBUTING.md');
  writeFileSync(contributingPath, custom);

  const second = run(dir);
  assert.equal(second.status, 0, second.stderr);
  assert.deepEqual(readFileSync(contributingPath), custom);
  const keptSection = second.stdout.match(/Kept existing[^\n]*\n((?:  [^\n]+\n)+)/);
  assert.ok(keptSection, `expected "Kept existing" section in stdout:\n${second.stdout}`);
  assert.match(keptSection[1], /^  CONTRIBUTING\.md$/m);

  // With --force, the hand-written CONTRIBUTING.md is replaced with the template output.
  const forced = run(dir, '--force');
  assert.equal(forced.status, 0, forced.stderr);
  const afterForce = readFileSync(contributingPath);
  assert.notDeepEqual(afterForce, custom);
  assert.deepEqual(afterForce, templateContributing);
});
