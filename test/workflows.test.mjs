import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { loadWorkflow, compile, fakeGitHub, fakeCore } from './helpers.mjs';

const DIR = fileURLToPath(new URL('../skills/magnet-bots/templates/workflows/', import.meta.url));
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
  const ROOT = fileURLToPath(new URL('../', import.meta.url));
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

test('copies of the bots run the same script as their template and have every setting', () => {
  // Copies are tuned per repo, so env values may differ. The script may not, and a setting the
  // template gained (like the MSG_* replies) must reach every copy.
  const ROOT = fileURLToPath(new URL('../', import.meta.url));
  const dirs = [join(ROOT, '.github', 'workflows')];
  for (const ex of readdirSync(join(ROOT, 'examples'), { withFileTypes: true })) {
    if (ex.isDirectory()) dirs.push(join(ROOT, 'examples', ex.name, '.github', 'workflows'));
  }
  let checked = 0;
  for (const dir of dirs) {
    let names = [];
    try { names = readdirSync(dir); } catch { continue; }
    for (const f of names.filter((n) => files.includes(n))) {
      const copy = loadWorkflow(join(dir, f));
      const template = loadWorkflow(join(DIR, f));
      const where = join(dir, f).slice(ROOT.length);
      assert.equal(copy.script, template.script, `${where}: script differs from skills/magnet-bots/templates/workflows/${f}`);
      const missing = Object.keys(template.env).filter((key) => !(key in copy.env));
      assert.deepEqual(missing, [], `${where}: missing env keys from its template`);
      checked++;
    }
  }
  assert.ok(checked >= 10, `only ${checked} copies compared`);
});

test('workflows that run on pull_request_target never check out code', () => {
  for (const f of files) {
    const { text } = loadWorkflow(join(DIR, f));
    if (text.includes('pull_request_target')) assert.ok(!/actions\/checkout/.test(text), `${f} checks out code under pull_request_target`);
  }
});

async function runClaim(body, { issue, overrides, assignedOpen = [], association = 'NONE' } = {}) {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-claim.yml'));
  const github = fakeGitHub({
    issues: { 7: issue ?? { state: 'open', labels: [{ name: 'good first issue' }], assignees: [] } },
    listForRepo: () => assignedOpen,
  });
  const context = {
    repo: { owner: 'o', repo: 'r' },
    payload: { issue: { number: 7 }, comment: { body, user: { login: 'newbie' }, author_association: association } },
  };
  await compile(script)(github, context, fakeCore(), { env: { ...env, ...overrides } });
  return github.calls.filter((c) => !['issues.get', 'issues.listForRepo'].includes(c.name));
}

test('claim: natural-language requests get assigned', async () => {
  for (const body of ['/assign', "Hi! I'd love to work on this", 'can this be assigned to me?', 'Can I take this up?']) {
    const calls = await runClaim(body);
    assert.equal(calls[0]?.name, 'issues.addAssignees', `"${body}" was not treated as a claim`);
  }
});

test('claim: custom replies expand known placeholders and preserve unknown ones', async () => {
  const overrides = { MSG_ASSIGNED: '¡Hola @{login}! #{number} · {days} días · {login} {unknown} {constructor}' };
  const calls = await runClaim('/assign', { overrides });
  assert.equal(calls.at(-1).params.body, '¡Hola @newbie! #7 · 7 días · newbie {unknown} {constructor}');
  const defaults = await runClaim('/assign');
  assert.match(defaults.at(-1).params.body, /^Assigned to @newbie\. You have \*\*7 days/);
});

async function runWelcome(kind, overrides = {}, repo) {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-welcome.yml'));
  const github = fakeGitHub({ repo, listForRepo: () => [] });
  const item = { number: 3, user: { login: 'newbie' } };
  const context = { repo: { owner: 'o', repo: 'r' }, payload: { [kind]: item } };
  await compile(script)(github, context, fakeCore(), { env: { ...env, ...overrides } });
  return github.calls.find((c) => c.name === 'issues.createComment').params.body;
}

test('welcome: issue and PR messages can be translated independently', async () => {
  const overrides = {
    MSG_WELCOME_ISSUE: '¡Hola @{login}!\n{questions}',
    MSG_WELCOME_PR: 'Gracias por #{number} en {repo}. Revisión en {review_time}.',
    REVIEW_TIME: '2 días',
  };
  assert.equal(await runWelcome('issue', overrides), '¡Hola @newbie!\nhttps://github.com/o/r/discussions');
  assert.equal(await runWelcome('pull_request', overrides), 'Gracias por #3 en r. Revisión en 2 días.');
  assert.match(await runWelcome('issue'), /^Thanks for opening your first issue here, @newbie!/);
  assert.match(await runWelcome('pull_request'), /within 48 hours/);
});

test('welcome: use the default if an optional placeholder renders an empty comment', async () => {
  const repo = { default_branch: 'main', has_discussions: false };
  const fallback = await runWelcome('issue', {}, repo);
  assert.equal(await runWelcome('issue', { MSG_WELCOME_ISSUE: ' {questions} ' }, repo), fallback);
});

test('claim: taken replies can mention all current assignees', async () => {
  const issue = { state: 'open', labels: [], assignees: [{ login: 'ana' }, { login: 'sam' }] };
  const calls = await runClaim('/assign', { issue, overrides: { MSG_TAKEN: 'Asignado a {assignees}.' } });
  assert.equal(calls[0].params.body, 'Asignado a @ana, @sam.');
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

async function runIdle(since, overrides = {}, comments = []) {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-unassign-idle.yml'));
  const assignee = { login: 'ana' };
  const issue = { number: 7, labels: [], assignees: [assignee] };
  const github = fakeGitHub({ listForRepo: () => [issue], comments });
  const paginate = github.paginate;
  github.paginate = async (route, params) => {
    if (typeof route === 'string' && route.endsWith('/events')) {
      return [{ event: 'assigned', assignee, created_at: new Date(since).toISOString() }];
    }
    return paginate(route, params);
  };
  await compile(script)(github, { repo: { owner: 'o', repo: 'r' } }, fakeCore(), { env: { ...env, ...overrides } });
  return github.calls.find((c) => c.name === 'issues.createComment')?.params.body;
}

test('idle: translated reminders keep the marker and are sent only once', async () => {
  const since = Date.now() - 5.5 * 864e5;
  const overrides = { MSG_REMINDER: 'Hola @{login}, quedan {remaining} días para #{number}. {unknown}' };
  const body = await runIdle(since, overrides);
  const marker = `<!-- magnet:remind ana ${since} -->\n`;
  assert.equal(body, marker + 'Hola @ana, quedan 2 días para #7. {unknown}');
  const bot = { login: 'github-actions[bot]' };
  assert.equal(await runIdle(since, overrides, [{ body, user: bot }]), undefined);
  assert.equal(await runIdle(since, overrides, [{ body, user: { login: 'someone' } }]), body);
  assert.equal(await runIdle(since, overrides, [{ body: 'Quoted: ' + body, user: bot }]), body);
  assert.ok((await runIdle(since, { MSG_REMINDER: '  ' })).startsWith(marker + "Hey @ana, how's this going?"));
});

test('idle: unassignment uses the configured limit and falls back to English', async () => {
  const since = Date.now() - 10 * 864e5;
  const overrides = { DAYS_LIMIT: '9', MSG_UNASSIGNED_IDLE: '@{login}: {days} días sin actividad en {owner}/{repo}.' };
  assert.equal(await runIdle(since, overrides), '@ana: 9 días sin actividad en o/r.');
  assert.match(await runIdle(since), /^@ana it's been 7 days without a PR or an update/);
});

async function runThanks(count, overrides = {}) {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-merged-thanks.yml'));
  const github = fakeGitHub({ search: () => ({ total_count: count }) });
  const pr = { number: 8, user: { login: 'ana' }, merged: true };
  const context = { repo: { owner: 'o', repo: 'r' }, payload: { pull_request: pr } };
  await compile(script)(github, context, fakeCore(), { env: { ...env, ...overrides } });
  return github.calls.find((c) => c.name === 'issues.createComment').params.body;
}

test('merged-thanks: first and returning contributors can get different translations', async () => {
  const overrides = {
    MSG_THANKS_FIRST: '¡Gracias @{login}!\n{owner}/{repo} #{number}',
    MSG_THANKS: '@{login}: {count} PRs. {login} {constructor}',
  };
  assert.equal(await runThanks(1, overrides), '¡Gracias @ana!\no/r #8');
  assert.equal(await runThanks(3, overrides), '@ana: 3 PRs. ana {constructor}');
  const links = await runThanks(1, { MSG_THANKS_FIRST: '{gfi}\n{hw}' });
  assert.match(links, /good\+first\+issue.*\n.*help\+wanted/);
  const first = await runThanks(1, { MSG_THANKS_FIRST: '  ' });
  assert.match(first, /^🎉 Merged! Congratulations on your first contribution to r, @ana\./);
  assert.match(first, /a ⭐ on the repo/);
  assert.match(await runThanks(3), /^Merged, thanks @ana! That's 3 merged PRs here\./);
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

test('shoutout: post counts only outside contributors in the table', async () => {
  const { script, env } = loadWorkflow(join(DIR, 'magnet-shoutout.yml'));
  const merged = [
    { number: 10, user: { login: 'maint', type: 'User' } },
    { number: 11, user: { login: 'maint', type: 'User' } },
    { number: 12, user: { login: 'dependabot[bot]', type: 'Bot' } },
    { number: 13, user: { login: 'ana', type: 'User' } },
    { number: 14, user: { login: 'ana', type: 'User' } },
    { number: 15, user: { login: 'sam', type: 'User' } },
  ];
  const github = fakeGitHub({
    collaborators: [{ login: 'maint', permissions: { push: true } }],
    search: (p) => {
      if (p.q.includes('author:ana')) return { total_count: 0, items: [] };
      if (p.q.includes('author:sam')) return { total_count: 2, items: [] };
      return { total_count: merged.length, items: merged };
    },
  });
  const realSetTimeout = globalThis.setTimeout;
  globalThis.setTimeout = (fn, _ms, ...args) => {
    fn(...args);
    return 0;
  };
  try {
    await compile(script)(github, { repo: { owner: 'o', repo: 'r' } }, fakeCore(), { env });
  } finally {
    globalThis.setTimeout = realSetTimeout;
  }
  const issue = github.calls.find((c) => c.name === 'issues.create');
  assert.ok(issue, 'shoutout issue was not created');
  const { body } = issue.params;
  assert.match(body, /on r: 3 pull requests merged from 2 contributors, 1 of them making their first contribution\./);
  assert.match(body, /^\| @ana 🌱 \| 2 \| #13, #14 \|$/m);
  assert.match(body, /^\| @sam \| 1 \| #15 \|$/m);
  assert.doesNotMatch(body, /@maint|dependabot\[bot\]/);
});
