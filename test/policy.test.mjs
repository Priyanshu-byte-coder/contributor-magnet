import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const install = fileURLToPath(new URL('../skills/magnet-bots/scripts/install.mjs', import.meta.url));
const policy = fileURLToPath(new URL('../skills/magnet-bots/scripts/policy.mjs', import.meta.url));
const node = (script, ...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });

function repo(t) {
  const root = mkdtempSync(join(tmpdir(), 'cm-policy-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('policy: covers exactly the installed bots that use pull_request_target, with all their events', (t) => {
  const root = repo(t);
  assert.equal(node(install, '--target', root).status, 0);
  const r = node(policy, '--target', root, '--json');
  assert.equal(r.status, 0, r.stderr);
  const body = JSON.parse(r.stdout);
  assert.equal(body.enforcement, 'active');
  assert.deepEqual(body.conditions.workflow_path.include, [
    '.github/workflows/magnet-merged-thanks.yml',
    '.github/workflows/magnet-pr-hygiene.yml',
    '.github/workflows/magnet-pr-labels.yml',
    '.github/workflows/magnet-welcome.yml',
  ]);
  assert.deepEqual(body.rules, [{ type: 'restrict_action_events', parameters: { allowed_events: ['issues', 'pull_request_target'] } }]);
});

test('policy: a program tracker is included by its file name', (t) => {
  const root = repo(t);
  node(install, '--target', root, '--only', 'claim', '--program', 'gssoc', '--end', '2027-08-15');
  const body = JSON.parse(node(policy, '--target', root, '--json').stdout);
  assert.deepEqual(body.conditions.workflow_path.include, ['.github/workflows/magnet-program-gssoc.yml']);
});

test('policy: inline on: lists are read too', (t) => {
  const root = repo(t);
  mkdirSync(join(root, '.github', 'workflows'), { recursive: true });
  writeFileSync(join(root, '.github', 'workflows', 'magnet-custom.yml'), 'name: x\non: [pull_request_target, workflow_dispatch]\njobs: {}\n');
  const body = JSON.parse(node(policy, '--target', root, '--json').stdout);
  assert.deepEqual(body.rules[0].parameters.allowed_events, ['pull_request_target', 'workflow_dispatch']);
});

test('policy: nothing to allow when no bot uses pull_request_target', (t) => {
  const root = repo(t);
  node(install, '--target', root, '--only', 'claim,stale');
  const r = node(policy, '--target', root);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Nothing to allow/);
});

test('policy: without --apply it is a dry run that prints the manual steps', (t) => {
  const root = repo(t);
  node(install, '--target', root, '--only', 'welcome');
  const r = node(policy, '--target', root);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Dry run/);
  assert.match(r.stdout, /Settings → Actions → Policies/);
});

test('policy: installer points to it when a bot needs pull_request_target', (t) => {
  const root = repo(t);
  assert.match(node(install, '--target', root, '--only', 'welcome').stdout, /bots-policy/);
  assert.doesNotMatch(node(install, '--target', repo(t), '--only', 'claim').stdout, /bots-policy/);
});

test('policy: unknown argument exits 2', () => {
  assert.equal(node(policy, '--nope').status, 2);
});
