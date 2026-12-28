import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/cli.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('cli: --help lists every command and exits 0', () => {
  const r = run('--help');
  assert.equal(r.status, 0);
  for (const c of ['audit', 'scaffold', 'labels', 'bots', 'bots-policy', 'scan', 'file-issues', 'pr-queue', 'merge-chain']) {
    assert.match(r.stdout, new RegExp(`\\n  ${c} `));
  }
});

test('cli: unknown command exits 2', () => {
  const r = run('frobnicate');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Unknown command "frobnicate"/);
});

test('cli: every command forwards --help to its script', () => {
  for (const c of ['audit', 'scaffold', 'labels', 'bots', 'bots-policy', 'scan', 'file-issues', 'pr-queue', 'merge-chain']) {
    const r = run(c, '--help');
    assert.equal(r.status, 0, `${c} --help: ${r.stderr}`);
  }
});

test('cli: a bare path audits offline and writes the report', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'cm-cli-')), 'report');
  const example = fileURLToPath(new URL('../examples/magnet-repo', import.meta.url));
  const r = run(example, '--offline', '--out', out);
  assert.equal(r.status, 0, r.stderr);
  const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
  assert.equal(typeof report.score, 'number');
});

test('read-only commands reject unknown flags before doing any work', () => {
  for (const command of ['audit', 'scan', 'pr-queue']) {
    const result = run(command, '--offlin');
    assert.equal(result.status, 2, command);
    assert.match(result.stderr, /Unknown argument: --offlin/);
    assert.match(result.stderr, /Usage:/);
  }
});

test('audit rejects a missing or unsupported theme', () => {
  for (const values of [[], ['purple']]) {
    const result = run('audit', '--theme', ...values);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /--theme must be dark or light/);
    assert.match(result.stderr, /Usage:/);
  }
});

test('file-issues rejects unknown flags and missing --repo value before doing any work', () => {
  const typo = run('file-issues', 'issues.json', '--crete');
  assert.equal(typo.status, 2);
  assert.match(typo.stderr, /Unknown argument: --crete/);
  assert.match(typo.stderr, /Usage:/);

  for (const extra of [[], ['--create']]) {
    const missing = run('file-issues', 'issues.json', '--repo', ...extra);
    assert.equal(missing.status, 2);
    assert.match(missing.stderr, /Missing value for --repo/);
    assert.match(missing.stderr, /Usage:/);
  }
});
