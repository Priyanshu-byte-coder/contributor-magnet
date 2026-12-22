import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadWorkflow, compile, fakeGitHub, fakeCore } from './helpers.mjs';

const DIR = new URL('../skills/magnet-bots/templates/workflows/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const files = readdirSync(DIR).filter((f) => f.endsWith('.yml'));

test('every workflow template has a valid github-script body or uses an action', () => {
  assert.ok(files.length >= 10);
  for (const f of files) {
    const { text, script } = loadWorkflow(join(DIR, f));
    if (!script) {
      assert.match(text, /uses: actions\/stale@/, `${f} has no script and no known action`);
      continue;
    }
    assert.doesNotThrow(() => compile(script), `${f} does not compile`);
    // Untrusted event data must never be spliced into the script with ${{ }} (script injection).
    assert.ok(!/\$\{\{/.test(script), `${f} uses \${{ }} inside the script`);
  }
});

test('copies of the bots in this repo and the examples compile too', () => {
  // The templates get fixed first; copies in .github/ and examples/ can be left behind.
  const ROOT = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
  const dirs = [join(ROOT, '.github', 'workflows')];
  for (const ex of readdirSync(join(ROOT, 'examples'), { withFileTypes: true })) {
    if (ex.isDirectory()) dirs.push(join(ROOT, 'examples', ex.name, '.github', 'workflows'));
  }
  let checked = 0;
  for (const dir of dirs) {
    let names = [];
    try { names = readdirSync(dir); } catch { continue; }
    for (const f of names.filter((n) => /^magnet-.*\.ya?ml$/.test(n))) {
      const { script } = loadWorkflow(join(dir, f));
      if (!script) continue;
      assert.doesNotThrow(() => compile(script), `${join(dir, f)} does not compile`);
      checked++;
    }
  }
  assert.ok(checked >= 10, `only ${checked} copies found`);
});

test('workflows that run on pull_request_target never check out code', () => {
  for (const f of files) {
    const { text } = loadWorkflow(join(DIR, f));
    if (text.includes('pull_request_target')) assert.ok(!/actions\/checkout/.test(text), `${f} checks out code under pull_request_target`);
  }
});

async function runClaim(body, { issue, assignedOpen = [], association = 'NONE' } = {}) {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-claim.yml'));
  const github = fakeGitHub({
    issues: { 7: issue ?? { state: 'open', labels: [{ name: 'good first issue' }], assignees: [] } },
    listForRepo: () => assignedOpen,
  });
  const context = {
    repo: { owner: 'o', repo: 'r' },
    payload: { issue: { number: 7 }, comment: { body, user: { login: 'newbie' }, author_association: association } },
  };
  await compile(script)(github, context, fakeCore(), { env });
  return github.calls.filter((c) => !['issues.get', 'issues.listForRepo'].includes(c.name));
}

test('claim: natural-language requests get assigned', async () => {
  for (const body of ['/assign', "Hi! I'd love to work on this", 'can this be assigned to me?', 'Can I take this up?']) {
    const calls = await runClaim(body);
    assert.equal(calls[0]?.name, 'issues.addAssignees', `"${body}" was not treated as a claim`);
  }
});

test('claim: unrelated comments and quotes are ignored', async () => {
  for (const body of ['This bug also happens on Safari', '> /assign\nagreed with the above']) {
    assert.equal((await runClaim(body)).length, 0, `"${body}" triggered the bot`);
  }
});

test('claim: taken issues and the cap are respected', async () => {
  const taken = await runClaim('/assign', { issue: { state: 'open', labels: [], assignees: [{ login: 'someone' }] } });
  assert.deepEqual(taken.map((c) => c.name), ['issues.createComment']);
  assert.match(taken[0].params.body, /taken by @someone/);

  const hoard = Array.from({ length: 5 }, (_, i) => ({ number: i + 1 }));
  const capped = await runClaim('/assign', { assignedOpen: hoard });
  assert.deepEqual(capped.map((c) => c.name), ['issues.createComment']);
  assert.match(capped[0].params.body, /limit is 5/);

  const maintainer = await runClaim('/assign', { assignedOpen: hoard, association: 'OWNER' });
  assert.equal(maintainer[0].name, 'issues.addAssignees');
});

test('duplicates: flags a near-identical title and never closes', async () => {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-duplicates.yml'));
  const github = fakeGitHub({
    listForRepo: (p) => (p.state === 'open'
      ? [{ number: 3, title: 'Dark mode toggle missing on settings page', state: 'open' }, { number: 4, title: 'Typo in README', state: 'open' }]
      : []),
  });
  const context = { repo: { owner: 'o', repo: 'r' }, payload: { issue: { number: 9, title: 'Settings page is missing a dark mode toggle' } } };
  await compile(script)(github, context, fakeCore(), { env });
  const comment = github.calls.find((c) => c.name === 'issues.createComment');
  assert.ok(comment, 'no duplicate comment');
  assert.match(comment.params.body, /#3/);
  assert.doesNotMatch(comment.params.body, /#4/);
  assert.ok(!github.calls.some((c) => c.name === 'issues.update'), 'it must not close issues');
});

test('program: only opted-in PRs get labels, level comes from the linked issue', async () => {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-program.yml'));
  const run = async (body) => {
    const github = fakeGitHub({ issues: { 5: { labels: [{ name: 'level: intermediate' }] } } });
    const context = {
      eventName: 'pull_request_target',
      repo: { owner: 'o', repo: 'r' },
      payload: { action: 'opened', pull_request: { number: 11, body, labels: [], user: { login: 'c', type: 'User' }, author_association: 'CONTRIBUTOR', head: { sha: 'abc' } } },
    };
    await compile(script)(github, context, fakeCore(), { env: { ...env, END: '2999-01-01T00:00:00Z', LABEL_GAP_MS: '0' } });
    return github.calls;
  };
  const optedOut = await run('Closes #5\n- [ ] I am taking part in Social Winter of Code');
  assert.equal(optedOut.filter((c) => c.name === 'issues.addLabels').length, 0);

  const optedIn = await run('Closes #5\n- [x] I am taking part in Social Winter of Code 2027');
  const added = optedIn.filter((c) => c.name === 'issues.addLabels').flatMap((c) => c.params.labels);
  assert.deepEqual(added, ['PROGRAM_LABEL_HERE', 'level 2']);
  assert.equal(optedIn.find((c) => c.name === 'repos.createCommitStatus').params.state, 'success');
});
