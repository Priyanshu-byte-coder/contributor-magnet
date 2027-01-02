import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scan = fileURLToPath(new URL('../skills/magnet-issues/scripts/scan.mjs', import.meta.url));
const calendar = fileURLToPath(new URL('../skills/magnet-programs/scripts/calendar.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [scan, ...args], { encoding: 'utf8' });

function makeFixture(t, files) {
  const dir = mkdtempSync(join(tmpdir(), 'magnet-scan-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  for (const [rel, content] of Object.entries(files)) {
    const full = join(dir, rel);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
  return dir;
}

test('scan detects todo, untested, i18n, large-file, and tooling leads while skipping non-issues', (t) => {
  const filler = (n) => 'export const line = 1;\n'.repeat(n);
  const repo = makeFixture(t, {
    'package.json': JSON.stringify({ name: 'fixture', scripts: { test: 'node --test' } }),
    'src/todo.js': [
      '// TODO: x',
      '// TODO: handle empty responses cleanly',
      '// FIXME: avoid crashing on null input',
      filler(22),
    ].join('\n'),
    'src/covered.js': filler(25),
    'src/orphan.js': filler(25),
    'src/huge.js': filler(900),
    'test/covered.test.js': "import { line } from '../src/covered.js';\n// mentions todo and huge\nconsole.log(line);\n",
    'locales/en.json': JSON.stringify({ hello: 'Hello', save: 'Save' }),
    'locales/fr.json': JSON.stringify({ hello: 'Bonjour' }),
    'locales/es.json': JSON.stringify({ hello: 'Hola', save: 'Guardar' }),
  });

  const outFile = join(repo, 'leads.json');
  const result = run(repo, '--out', outFile);
  assert.equal(result.status, 0, result.stderr);
  const leads = JSON.parse(readFileSync(outFile, 'utf8'));

  // Positive assertions: one (or expected) lead of each kind with exact kind, file, and level.
  assert.ok(
    leads.some((l) => l.kind === 'todo' && l.file === 'src/todo.js' && l.level === 'beginner' && l.note.includes('handle empty responses')),
    `expected beginner TODO lead:\n${JSON.stringify(leads, null, 2)}`,
  );
  assert.ok(
    leads.some((l) => l.kind === 'todo' && l.file === 'src/todo.js' && l.level === 'intermediate' && l.note.includes('avoid crashing')),
    `expected intermediate FIXME lead:\n${JSON.stringify(leads, null, 2)}`,
  );
  assert.ok(
    leads.some((l) => l.kind === 'untested' && l.file === 'src/orphan.js' && l.level === 'beginner'),
    `expected untested lead for src/orphan.js:\n${JSON.stringify(leads, null, 2)}`,
  );
  assert.ok(
    leads.some((l) => l.kind === 'i18n' && l.file === 'locales/fr.json' && l.level === 'beginner'),
    `expected i18n lead for locales/fr.json:\n${JSON.stringify(leads, null, 2)}`,
  );
  assert.ok(
    leads.some((l) => l.kind === 'large-file' && l.file === 'src/huge.js' && l.level === 'advanced'),
    `expected large-file lead for src/huge.js:\n${JSON.stringify(leads, null, 2)}`,
  );
  assert.ok(
    leads.some((l) => l.kind === 'tooling' && l.file === 'package.json' && l.level === 'intermediate' && l.note.includes('lint')),
    `expected tooling lead for missing lint script:\n${JSON.stringify(leads, null, 2)}`,
  );
  assert.ok(
    leads.some((l) => l.kind === 'tooling' && l.file === '.github/workflows' && l.level === 'intermediate'),
    `expected tooling lead for missing CI workflow:\n${JSON.stringify(leads, null, 2)}`,
  );

  // Negative assertions: short TODO, covered module, complete locale, and no-tests must not fire.
  assert.equal(leads.some((l) => l.kind === 'todo' && l.note === 'TODO: x'), false);
  assert.equal(leads.some((l) => l.kind === 'untested' && l.file === 'src/covered.js'), false);
  assert.equal(leads.some((l) => l.kind === 'i18n' && l.file === 'locales/es.json'), false);
  assert.equal(leads.some((l) => l.kind === 'no-tests'), false);

  // --limit caps the printed leads while --out retains all leads.
  assert.ok(leads.length > 2, `expected more than 2 leads, got ${leads.length}`);
  const limited = run(repo, '--limit', '2', '--out', outFile);
  assert.equal(limited.status, 0, limited.stderr);
  const printed = limited.stdout.match(/^\[(beginner|intermediate|advanced)\]/gm) || [];
  assert.equal(printed.length, 2, `expected 2 printed leads:\n${limited.stdout}`);
  assert.match(limited.stdout, new RegExp(`…and ${leads.length - 2} more in `));
});

test('scan reports no-tests when a repo has source files and no test files', (t) => {
  const repo = makeFixture(t, {
    'src/worker.js': 'export const run = () => 42;\n',
    '.github/workflows/ci.yml': 'name: ci\n',
  });
  const outFile = join(repo, 'leads.json');
  const result = run(repo, '--out', outFile);
  assert.equal(result.status, 0, result.stderr);
  const leads = JSON.parse(readFileSync(outFile, 'utf8'));
  assert.deepEqual(
    leads.map((l) => ({ kind: l.kind, file: l.file, level: l.level })),
    [{ kind: 'no-tests', file: '', level: 'intermediate' }],
  );
});

test('scan rejects a bad --limit and a missing --out value, and calendar rejects unknown arguments with exit 2', (t) => {
  const repo = makeFixture(t, { 'src/worker.js': 'export const run = () => 42;\n' });
  for (const args of [['--limit', 'abc'], ['--limit', '0'], ['--limit', '-1'], ['--out'], ['--out', '--limit', '2']]) {
    const result = run(repo, ...args);
    assert.equal(result.status, 2, `${args.join(' ')}: ${result.stdout} ${result.stderr}`);
    assert.match(result.stderr, /Usage:/);
  }
  const bogus = spawnSync(process.execPath, [calendar, '--bogus'], { encoding: 'utf8' });
  assert.equal(bogus.status, 2, bogus.stderr);
  assert.match(bogus.stderr, /Unknown argument/);
});
