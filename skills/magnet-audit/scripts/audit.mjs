#!/usr/bin/env node
// Contributor-Readiness audit for an open source repo.
//
//   node audit.mjs [path]                    local checkout (GitHub repo read from git remote)
//   node audit.mjs --repo owner/name          any public GitHub repo, no checkout needed
//   node audit.mjs . --out magnet-report      where to write report.md, report.json and card.svg
//   node audit.mjs . --offline                file checks only, no network
//   node audit.mjs . --name acme/app          name shown on the report and card
//   node audit.mjs . --theme light            light report card (default: dark)
//
// Zero dependencies. Node 18+. Uses GITHUB_TOKEN, GH_TOKEN or `gh auth token` when available.

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join, basename } from 'node:path';
import { api, paginate, parseRepo, repoFromGitRemote, token } from './github.mjs';
import { localFiles, remoteFiles, interestingFiles } from './files.mjs';
import { runChecks, CATEGORIES, _internal } from './checks.mjs';
import { renderCard, badgeMarkdown } from './card.mjs';

const { median, hours, MAINTAINER, GFI, HELP } = _internal;
const DAY = 864e5;

const USAGE = 'Usage: node audit.mjs [path] [--repo owner/name] [--out dir] [--name label] [--offline] [--json] [--sample 1-100] [--theme dark|light]';

function usageError(message) {
  console.error(message);
  console.error(USAGE);
  process.exit(2);
}

function requireValue(argv, index, flag) {
  const value = argv[index];
  if (value === undefined || value.trim() === '' || value.startsWith('-')) {
    usageError(`${flag} requires a value`);
  }
  return value;
}

function parseArgs(argv) {
  const args = { path: null, repo: null, name: null, out: 'magnet-report', offline: false, json: false, sample: null, theme: 'dark' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--repo') args.repo = requireValue(argv, ++i, '--repo');
    else if (a === '--out') args.out = requireValue(argv, ++i, '--out');
    else if (a === '--name') args.name = requireValue(argv, ++i, '--name');
    else if (a === '--offline') args.offline = true;
    else if (a === '--json') args.json = true;
    else if (a === '--sample') {
      const raw = argv[++i];
      const n = raw !== undefined && raw.trim() !== '' ? Number(raw) : NaN;
      if (!Number.isInteger(n) || n < 1 || n > 100) usageError('--sample must be a whole number from 1 to 100');
      args.sample = n;
    }
    else if (a === '--theme') {
      args.theme = argv[++i];
      if (!['dark', 'light'].includes(args.theme)) usageError('--theme must be dark or light');
    }
    else if (a === '-h' || a === '--help') args.help = true;
    else if (a.startsWith('--')) usageError(`Unknown argument: ${a}`);
    else args.path = a;
  }
  return args;
}

const isHuman = (u) => u && u.type !== 'Bot' && !/\[bot\]$/.test(u.login || '');

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx]);
      }
    }),
  );
  return out;
}

async function gatherApi({ owner, repo }, meta, sampleSize) {
  const base = `/repos/${owner}/${repo}`;
  const now = Date.now();
  const onlyIssues = (xs) => xs.filter((i) => !i.pull_request);

  const [labels, gfi, helpWanted, recent, closedPrs, openPrs] = await Promise.all([
    paginate(`${base}/labels`, 2000), // big projects have 1,000+ labels
    paginate(`${base}/issues?state=open&labels=${encodeURIComponent(GFI)}`, 300).then(onlyIssues),
    paginate(`${base}/issues?state=open&labels=${encodeURIComponent(HELP)}`, 300).then(onlyIssues),
    api(`${base}/issues?state=all&sort=created&direction=desc&per_page=100`),
    api(`${base}/pulls?state=closed&sort=updated&direction=desc&per_page=100`),
    paginate(`${base}/pulls?state=open`, 300),
  ]);

  // Time to first maintainer response on issues and PRs opened by outside people.
  const outside = (recent || [])
    .filter((i) => isHuman(i.user) && !MAINTAINER.has(i.author_association))
    .filter((i) => now - Date.parse(i.created_at) < 180 * DAY)
    .slice(0, sampleSize);
  const responseTimes = await mapLimit(outside, 6, async (item) => {
    const author = item.user.login;
    const byMaintainer = (x) => isHuman(x.user) && x.user.login !== author && MAINTAINER.has(x.author_association);
    const comments = (await api(`${base}/issues/${item.number}/comments?per_page=50`)) || [];
    const reviews = item.pull_request ? (await api(`${base}/pulls/${item.number}/reviews?per_page=50`)) || [] : [];
    const times = [
      ...comments.filter(byMaintainer).map((c) => Date.parse(c.created_at)),
      ...reviews.filter(byMaintainer).map((r) => Date.parse(r.submitted_at)),
    ];
    if (item.closed_at) times.push(Date.parse(item.closed_at)); // closing is an answer too
    const first = times.length ? Math.min(...times) : now; // still waiting: count the wait so far
    return hours(first - Date.parse(item.created_at));
  });

  const merged = (closedPrs || [])
    .filter((p) => p.merged_at && isHuman(p.user) && !MAINTAINER.has(p.author_association))
    .slice(0, 30)
    .map((p) => hours(Date.parse(p.merged_at) - Date.parse(p.created_at)));

  const humanOpen = openPrs.filter((p) => isHuman(p.user));
  const stale = humanOpen.filter((p) => now - Date.parse(p.updated_at) > 30 * DAY).length;

  return {
    meta,
    labels,
    gfi,
    helpWanted,
    response: { samples: responseTimes.length, medianHours: median(responseTimes) },
    merge: { samples: merged.length, medianHours: median(merged) },
    prs: { open: humanOpen.length, stale },
  };
}

// Orgs can share CONTRIBUTING, CODE_OF_CONDUCT and more from their `.github` repo.
// GitHub's community profile reports those; read them so the doc checks see the real text.
async function addInheritedDocs({ owner, repo }, files) {
  const profile = await api(`/repos/${owner}/${repo}/community/profile`).catch(() => null);
  const wanted = { contributing: 'CONTRIBUTING.md', code_of_conduct: 'CODE_OF_CONDUCT.md', pull_request_template: '.github/pull_request_template.md' };
  for (const [key, virtualPath] of Object.entries(wanted)) {
    const url = profile?.files?.[key]?.html_url;
    const m = url && url.match(/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/);
    if (!m || (m[1].toLowerCase() === owner.toLowerCase() && m[2].toLowerCase() === repo.toLowerCase())) continue;
    const text = await api(`/repos/${m[1]}/${m[2]}/contents/${m[4]}?ref=${m[3]}`, { accept: 'application/vnd.github.raw+json', raw: true }).catch(() => null);
    if (text) files.addVirtual(virtualPath, text);
  }
}

function markdownReport({ name, report, badge, mode }) {
  const lines = [];
  lines.push(`# Contributor-Readiness: ${name}`, '');
  lines.push(`**${report.score}/100 · ${report.grade.name}**${report.partial ? ' (partial: some checks were skipped, see below)' : ''}`, '');
  lines.push(badge, '');
  lines.push(`Mode: ${mode}. Generated ${new Date().toISOString().slice(0, 10)} by [contributor-magnet](https://github.com/Priyanshu-byte-coder/contributor-magnet).`, '');
  lines.push('| Category | Score |', '|---|---|');
  for (const c of report.categories) lines.push(`| ${c.title} | ${c.skipped ? 'not measured' : `${c.earned}/${c.possible}`} |`);
  lines.push('');
  if (report.fixes.length) {
    lines.push('## Biggest wins first', '');
    report.fixes.forEach((f, i) => {
      lines.push(`${i + 1}. **${f.title}** (+${f.points - f.earned}) · ${f.detail}. ${f.fix} → \`/${f.skill}\``);
    });
    lines.push('');
  }
  lines.push('## All checks', '');
  for (const cat of CATEGORIES) {
    lines.push(`### ${cat.title}`, '');
    for (const r of report.results.filter((x) => x.category === cat.id)) {
      const mark = r.skipped ? '⏭' : r.earned === r.points ? '✅' : r.earned > 0 ? '🟡' : '❌';
      const score = r.skipped ? `skipped: ${r.skipped}` : `${r.earned}/${r.points} · ${r.detail}`;
      lines.push(`- ${mark} ${r.title}: ${score}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log(USAGE);
    return;
  }

  const localPath = args.path && existsSync(args.path) ? resolve(args.path) : !args.path && !args.repo ? process.cwd() : null;
  const repo = parseRepo(args.repo) || (!localPath && parseRepo(args.path)) || (localPath ? repoFromGitRemote(localPath) : null);
  if (!localPath && !repo) {
    console.error('Give a local path or --repo owner/name.');
    process.exit(2);
  }
  if (!localPath && args.offline) {
    console.error('--offline needs a local checkout: an audit by --repo reads everything from GitHub.');
    process.exit(2);
  }

  let meta = null;
  let apiData = null;
  if (repo && !args.offline) {
    meta = await api(`/repos/${repo.owner}/${repo.repo}`);
    if (!meta) {
      console.error(`Repo ${repo.owner}/${repo.repo} not found or private.`);
      if (!localPath) process.exit(2);
    }
  }

  const files = localPath ? localFiles(localPath) : await remoteFiles(repo, meta.default_branch);
  if (files.prefetch) await files.prefetch(interestingFiles(files));

  if (meta) await addInheritedDocs(repo, files);

  if (meta) {
    const sample = args.sample || (token() ? 30 : 8);
    apiData = await gatherApi(repo, meta, sample);
  }

  const report = runChecks({ files, api: apiData });
  const name = args.name || (repo ? `${repo.owner}/${repo.repo}` : basename(localPath));
  const mode = apiData ? (localPath ? 'local files + GitHub data' : 'GitHub repo (remote)') : 'local files only';
  const badge = badgeMarkdown(report.score, report.grade, { partial: report.partial });

  const outDir = resolve(args.out);
  mkdirSync(outDir, { recursive: true });
  const json = { name, mode, generated: new Date().toISOString(), badge, ...report };
  writeFileSync(join(outDir, 'report.json'), JSON.stringify(json, null, 2));
  writeFileSync(join(outDir, 'report.md'), markdownReport({ name, report, badge, mode }));
  writeFileSync(join(outDir, 'card.svg'), renderCard({ name, report, theme: args.theme }));

  if (args.json) {
    console.log(JSON.stringify(json, null, 2));
    return;
  }
  console.log(`\n${name}: ${report.score}/100 · ${report.grade.name}${report.partial ? ' (partial)' : ''}  [${mode}]\n`);
  for (const c of report.categories) console.log(`  ${c.title.padEnd(18)} ${c.skipped ? 'not measured' : `${c.earned}/${c.possible}`}`);
  if (report.fixes.length) {
    console.log('\nTop fixes:');
    report.fixes.slice(0, 5).forEach((f, i) => console.log(`  ${i + 1}. +${f.points - f.earned} ${f.title}: ${f.detail}  → /${f.skill}`));
  }
  console.log(`\nWrote ${join(outDir, 'report.md')}, report.json and card.svg`);
  console.log(`Badge: ${badge}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
