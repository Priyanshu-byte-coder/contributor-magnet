#!/usr/bin/env node
// Find leads for contributor issues in a local checkout. Leads, not issues: read the code
// behind every lead before you file anything (a scan can "find" pages without an <h1>
// when the heading lives in a shared component).
//
//   node scan.mjs [path] [--out leads.json] [--limit 40]
//
// Looks for: TODO/FIXME/HACK comments, source files with no test that mentions them,
// translation files missing keys, very large files, and missing project scripts.

import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, relative, resolve, sep } from 'node:path';

const USAGE = "Usage:\n  node scan.mjs [path] [--out leads.json] [--limit 40]";
const args = process.argv.slice(2);
if (args.includes('-h') || args.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
const OPTIONS = new Set(['--out', '--limit']);
for (const arg of args) {
  if (arg.startsWith('--') && !OPTIONS.has(arg)) {
    console.error(`Unknown argument: ${arg}`);
    console.error(USAGE);
    process.exit(2);
  }
}
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null);
const fail = (message) => {
  console.error(message);
  console.error(USAGE);
  process.exit(2);
};
const valueFor = (name) => {
  if (!args.includes(name)) return null;
  const value = opt(name);
  if (!value || value.startsWith('--')) fail(`Missing value for ${name}`);
  return value;
};
const limitValue = valueFor('--limit');
if (limitValue !== null && (!/^\d+$/.test(limitValue) || Number(limitValue) < 1)) {
  fail(`Invalid --limit: ${limitValue} (expected a whole number of 1 or more)`);
}
const out = valueFor('--out');
const root = resolve(args.find((a, i) => !a.startsWith('--') && !['--out', '--limit'].includes(args[i - 1])) || '.');
const LIMIT = Number(limitValue || 40);

const SKIP = new Set(['.git', 'node_modules', 'dist', 'build', 'out', '.next', 'vendor', 'target', '.venv', 'venv', '__pycache__', 'coverage', '.turbo', 'public', 'static', 'assets', 'migrations', 'generated', '__generated__', 'docs', 'examples', 'fixtures', '__fixtures__', '__mocks__']);
const SRC = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.py', '.go', '.rs', '.rb', '.java', '.kt', '.swift', '.php', '.cs', '.vue', '.svelte', '.c', '.cc', '.cpp', '.h']);
const isTest = (p) => /(^|[/._-])(test|tests|spec|specs|__tests__|e2e)([/._-]|$)/i.test(p);

const files = [];
(function walk(dir) {
  let entries = [];
  try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
  for (const e of entries) {
    if (e.name.startsWith('.') && e.name !== '.github') continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(full); }
    else files.push(relative(root, full).split(sep).join('/'));
  }
})(root);

const read = (p) => { try { return statSync(join(root, p)).size < 1_000_000 ? readFileSync(join(root, p), 'utf8') : ''; } catch { return ''; } };
const src = files.filter((p) => SRC.has(extname(p)) && !isTest(p) && !/\.d\.ts$|\.config\.|\.min\./.test(p));
const tests = files.filter((p) => SRC.has(extname(p)) && isTest(p));
const leads = [];

// 1. TODO / FIXME / HACK comments
for (const p of src) {
  read(p).split('\n').forEach((line, i) => {
    const m = line.match(/(?:\/\/|#|\/\*|\*|<!--)\s*(TODO|FIXME|HACK|XXX)\b[:(]?\s*(.{0,140})/);
    if (m && m[2].trim().length > 8) leads.push({ kind: 'todo', level: m[1] === 'FIXME' ? 'intermediate' : 'beginner', file: p, line: i + 1, note: `${m[1]}: ${m[2].trim()}` });
  });
}

// 2. Source files no test mentions (by base name)
if (tests.length) {
  const testText = tests.map(read).join('\n');
  const untested = src
    .filter((p) => !/(^|\/)(index|main|app|types?|constants?|config)\.[a-z]+$/i.test(p))
    .map((p) => ({ p, name: basename(p, extname(p)), lines: read(p).split('\n').length }))
    .filter(({ name, lines }) => lines >= 20 && name.length > 2 && !new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(testText))
    .sort((a, b) => a.lines - b.lines); // small first: better first issues
  for (const u of untested) leads.push({ kind: 'untested', level: u.lines < 150 ? 'beginner' : 'intermediate', file: u.p, note: `${u.lines} lines, no test mentions "${u.name}"` });
} else if (src.length) {
  leads.push({ kind: 'no-tests', level: 'intermediate', file: '', note: 'No test files at all: set up the test runner with one example test, then file per-module test issues' });
}

// 3. Translation files missing keys compared with the most complete locale
const flat = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, `${pre}${k}.`) : [`${pre}${k}`]));
const localeFiles = files.filter((p) => /(^|\/)(locales?|messages|i18n|lang|translations)\/[a-zA-Z_-]{2,8}(\/[^/]+)?\.json$/.test(p));
const groups = new Map();
for (const p of localeFiles) {
  const dir = p.replace(/\/[^/]+\.json$/, '').replace(/\/[a-zA-Z_-]{2,8}$/, '');
  try { (groups.get(dir) || groups.set(dir, []).get(dir)).push({ p, keys: new Set(flat(JSON.parse(read(p)))) }); } catch {}
}
for (const [, list] of groups) {
  if (list.length < 2) continue;
  const base = list.reduce((a, b) => (b.keys.size > a.keys.size ? b : a));
  for (const l of list) {
    const missing = [...base.keys].filter((k) => !l.keys.has(k));
    if (missing.length) leads.push({ kind: 'i18n', level: 'beginner', file: l.p, note: `${missing.length} keys missing vs ${basename(base.p)} (e.g. ${missing.slice(0, 3).join(', ')})` });
  }
}

// 4. Very large files: refactor candidates for experienced contributors
for (const p of src) {
  const lines = read(p).split('\n').length;
  if (lines > 800) leads.push({ kind: 'large-file', level: 'advanced', file: p, note: `${lines} lines: candidate for splitting (agree on the plan in the issue first)` });
}

// 5. Project hygiene
const pkg = files.includes('package.json') ? JSON.parse(read('package.json') || '{}') : null;
if (pkg) {
  for (const s of ['test', 'lint']) if (!pkg.scripts?.[s]) leads.push({ kind: 'tooling', level: 'intermediate', file: 'package.json', note: `no "${s}" script` });
}
if (!files.some((p) => /^\.github\/workflows\//.test(p))) leads.push({ kind: 'tooling', level: 'intermediate', file: '.github/workflows', note: 'no CI workflow' });

const counts = leads.reduce((m, l) => ({ ...m, [l.kind]: (m[l.kind] || 0) + 1 }), {});
if (out) writeFileSync(out, JSON.stringify(leads, null, 2));
console.log(`Scanned ${files.length} files in ${root}`);
console.log(`Leads: ${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(', ') || 'none'}\n`);
const order = { beginner: 0, intermediate: 1, advanced: 2 };
for (const l of [...leads].sort((a, b) => order[a.level] - order[b.level]).slice(0, LIMIT)) {
  console.log(`[${l.level}] ${l.kind.padEnd(10)} ${l.file}${l.line ? `:${l.line}` : ''}  ${l.note}`);
}
if (leads.length > LIMIT) console.log(`\n…and ${leads.length - LIMIT} more${out ? ` in ${out}` : ' (use --out leads.json for all)'}`);
