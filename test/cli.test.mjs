import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMMANDS, normalizeAuditArgs } from '../bin/args.mjs';

const cli = fileURLToPath(new URL('../bin/cli.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });

test('cli: --help lists every command and exits 0', () => {
  const r = run('--help');
  assert.equal(r.status, 0);
  for (const c of ['audit', 'scaffold', 'labels', 'bots', 'bots-policy', 'scan', 'file-issues', 'pr-queue', 'merge-chain', 'calendar']) {
    assert.match(r.stdout, new RegExp(`\\n  ${c} `));
  }
});

test('cli: unknown command exits 2', () => {
  const r = run('frobnicate');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /Unknown command "frobnicate"/);
});

test('cli: every command forwards --help to its script', () => {
  for (const c of ['audit', 'scaffold', 'labels', 'bots', 'bots-policy', 'scan', 'file-issues', 'pr-queue', 'merge-chain', 'calendar']) {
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

test('audit rejects a missing or invalid --sample value before any network call', () => {
  for (const values of [[], ['abc'], ['0'], ['-5'], ['1.5'], ['101'], ['500']]) {
    const result = run('audit', '--sample', ...values);
    assert.equal(result.status, 2, JSON.stringify(values));
    assert.match(result.stderr, /--sample must be a whole number from 1 to 100/);
    assert.match(result.stderr, /Usage:.*--sample 1-100/);
  }
});

test('audit accepts boundary --sample values 1 and 100 offline', (t) => {
  const example = fileURLToPath(new URL('../examples/magnet-repo', import.meta.url));
  for (const value of ['1', '100']) {
    const dir = mkdtempSync(join(tmpdir(), 'cm-sample-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const result = run('audit', example, '--offline', '--sample', value, '--out', join(dir, 'report'));
    assert.equal(result.status, 0, result.stderr);
  }
});

test('cli: normalizeAuditArgs skips value-taking flags before rewriting owner/name', () => {
  assert.deepEqual(normalizeAuditArgs(['--theme', 'light', 'owner/repo'], () => false), [
    '--theme',
    'light',
    '--repo',
    'owner/repo',
  ]);
  assert.deepEqual(normalizeAuditArgs(['--out', 'my-org/report', 'owner/repo'], () => false), [
    '--out',
    'my-org/report',
    '--repo',
    'owner/repo',
  ]);
  assert.deepEqual(normalizeAuditArgs(['--name', 'acme/app', 'owner/repo'], () => false), [
    '--name',
    'acme/app',
    '--repo',
    'owner/repo',
  ]);
  assert.deepEqual(normalizeAuditArgs(['local/dir'], (p) => p === 'local/dir'), ['local/dir']);
});

test('readme: CLI commands table lists every command in COMMANDS', () => {
  const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
  for (const command of Object.keys(COMMANDS)) {
    assert.match(
      readme,
      new RegExp(`^\\|\\s*\`${command}\`\\s*\\|`, 'm'),
      `README.md CLI table is missing command "${command}"`,
    );
  }
});
