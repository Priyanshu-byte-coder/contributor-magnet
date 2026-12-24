import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compile, extractScripts } from './helpers.mjs';
import { audit, validate, render, publish, readSummary } from '../action.mjs';

const sha = 'a'.repeat(40);
const pr = { number: 7, state: 'open', base: { sha }, head: { sha, ref: 'feature', repo: { id: 42 } } };
const run = { event: 'pull_request', conclusion: 'success', head_sha: sha, head_branch: 'feature', head_repository: { id: 42 } };
const repo = { owner: 'o', repo: 'r' };

function examples() {
  const dir = mkdtempSync(join(tmpdir(), 'magnet test '));
  try {
    audit(pr, 'examples/quiet-repo', 'examples/magnet-repo', dir);
    return readSummary(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const scores = examples();

test('action: compare offline reports and omit unmeasured categories', () => {
  const body = render(validate(scores));
  assert.match(body, /100\/100 \(\+94\)/);
  assert.match(body, /Contributor docs \| 0\/20 \| 20\/20 \| \+20/);
  assert.doesNotMatch(body, /Responsiveness|0\/0/);
  assert.match(render({ ...scores, head: scores.base, base: scores.head }), /6\/100 \(-94\)/);
});

test('action: reject malformed scores, ignore extra artifact text', () => {
  for (const value of [-1, 999, 0.5, '10', null]) {
    assert.throws(() => validate({ ...scores, head: { ...scores.head, docs: value } }));
  }
  for (const bad of [{ number: '../1' }, { baseSha: 'oops' }, { head: {} }]) {
    assert.throws(() => validate({ ...scores, ...bad }));
  }
  assert.deepEqual(validate({ ...scores, title: '@everyone' }), scores);
});

function client(pull = pr) {
  const writes = [];
  const comments = [];
  const issues = {
    listComments() {},
    createComment: (params) => writes.push(params),
    updateComment: (params) => writes.push(params),
  };
  const github = { rest: { issues, pulls: { get: async () => ({ data: pull }) } },
    paginate: async () => comments };
  return { github, comments, writes };
}

test('action: create once, then edit only our own marked comment', async () => {
  const { github, comments, writes } = client();
  await publish(github, repo, run, scores);
  assert.equal(writes[0].issue_number, 7);
  const body = writes[0].body;
  comments.push({ id: 1, body, user: { login: 'someone' } },
    { id: 2, body: 'Welcome!', user: { login: 'github-actions[bot]' } },
    { id: 3, body, user: { login: 'github-actions[bot]' } });
  await publish(github, repo, run, { ...scores, head: scores.base });
  assert.equal(writes.length, 2);
  assert.equal(writes[1].comment_id, 3);
  assert.match(writes[1].body, /6\/100 \(0\)/);
});

test('action: skip stale, closed, unrelated or failed runs', async () => {
  for (const change of [{ head_sha: 'b'.repeat(40) }, { head_branch: 'different' },
    { head_repository: { id: 5 } }, { event: 'push' }, { conclusion: 'failure' },
    { pull_requests: [{ number: 8 }] }]) {
    const { github, writes } = client();
    await publish(github, repo, { ...run, ...change }, scores);
    assert.deepEqual(writes, []);
  }
  for (const change of [{ state: 'closed' }, { base: { sha: 'b'.repeat(40) } }]) {
    const { github, writes } = client({ ...pr, ...change });
    await publish(github, repo, run, scores);
    assert.deepEqual(writes, []);
  }
});

test('action: reject oversized and non-JSON artifacts before publishing', () => {
  const dir = mkdtempSync(join(tmpdir(), 'magnet-test-'));
  try {
    for (const content of ['not JSON', JSON.stringify(scores) + ' '.repeat(4096)]) {
      writeFileSync(join(dir, 'scores.json'), content);
      assert.throws(() => readSummary(dir));
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('action: scripts compile without interpolating event data and checkouts drop credentials', () => {
  const yaml = readFileSync(new URL('../action.yml', import.meta.url), 'utf8');
  for (const [, ref] of yaml.matchAll(/uses: actions\/[^@]+@(\S+)/g)) {
    assert.match(ref, /^[0-9a-f]{40}$/, 'pin nested actions to a commit');
  }
  const scripts = extractScripts(yaml);
  assert.equal(scripts.length, 3);
  for (const script of scripts) {
    assert.doesNotMatch(script, /\$\{\{/);
    assert.doesNotThrow(() => compile(script));
  }
  const steps = yaml.split(/^    - /m).filter((step) => step.includes('actions/checkout@'));
  assert.equal(steps.length, 2);
  for (const step of steps) {
    assert.match(step, /if: inputs.mode == 'audit'/);
    assert.match(step, /persist-credentials: false/);
  }
});
