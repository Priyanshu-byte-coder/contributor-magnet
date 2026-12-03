#!/usr/bin/env node
// Sync a label set to a GitHub repo and fix look-alike names. Dry run unless you pass --apply.
//
//   node labels.mjs --repo owner/name                    show what would change (nothing is written)
//   node labels.mjs --repo owner/name --apply            create missing labels, fix look-alikes
//   node labels.mjs --repo owner/name --file my.json     use your own label list
//   node labels.mjs --repo owner/name --update --apply   also overwrite colors and descriptions of labels you already have
//
// Look-alikes like "good-first-issue" or "Help Wanted" are renamed to the exact names GitHub's
// discovery reads ("good first issue", "help wanted"). If both exist, issues are moved over and
// the look-alike is deleted. Needs the GitHub CLI (`gh`) logged in with write access.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const USAGE = `Usage: node labels.mjs [--repo owner/name] [--file labels.json] [--update] [--apply]
Without --apply it only prints what it would change.`;
checkArgs(args, ['--apply', '--dry-run', '--update'], ['--repo', '--file']);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const DRY = !args.includes('--apply');
const UPDATE = args.includes('--update');
const repo = opt('--repo') || gh(['repo', 'view', '--json', 'nameWithOwner', '-q', '.nameWithOwner']).trim();
const file = opt('--file') || join(here, '..', 'templates', 'labels.json');
const wanted = JSON.parse(readFileSync(file, 'utf8'));

function checkArgs(argv, flags, options) {
  if (argv.includes('-h') || argv.includes('--help')) {
    console.log(USAGE);
    process.exit(0);
  }
  for (let i = 0; i < argv.length; i++) {
    if (options.includes(argv[i])) i++;
    else if (!flags.includes(argv[i])) {
      console.error(`Unknown argument: ${argv[i]}
${USAGE}`);
      process.exit(2);
    }
  }
}

function gh(argv, input) {
  return execFileSync('gh', argv, { encoding: 'utf8', input, stdio: ['pipe', 'pipe', 'pipe'] });
}
const ghApi = (method, path, fields = {}) => {
  const argv = ['api', '-X', method, path];
  for (const [k, v] of Object.entries(fields)) argv.push('-f', `${k}=${v}`);
  return DRY ? '' : gh(argv);
};
const enc = encodeURIComponent;

const lines = (out) => out.split('\n').filter(Boolean).map((l) => JSON.parse(l));
const existing = lines(gh(['api', `repos/${repo}/labels?per_page=100`, '--paginate', '--jq', '.[] | {name, color, description}']));
const byLower = new Map(existing.map((l) => [l.name.toLowerCase(), l]));
// "level:beginner" and "level: beginner" are the same label to a human; never create both.
const squash = (n) => n.toLowerCase().replace(/[\s_:-]+/g, '');
const bySquash = new Map(existing.map((l) => [squash(l.name), l]));
const log = (s) => console.log(`${DRY ? '[dry-run] ' : ''}${s}`);

// 1. Look-alikes of the two names GitHub discovery depends on.
const CANON = { 'good first issue': /^good[\s_-]*first[\s_-]*issues?$/i, 'help wanted': /^help[\s_-]*wanted$/i };
for (const [canon, re] of Object.entries(CANON)) {
  const exact = existing.find((l) => l.name === canon);
  for (const look of existing.filter((l) => l.name !== canon && re.test(l.name))) {
    if (!exact) {
      log(`rename "${look.name}" -> "${canon}"`);
      ghApi('PATCH', `repos/${repo}/labels/${enc(look.name)}`, { new_name: canon });
      byLower.delete(look.name.toLowerCase());
      byLower.set(canon, { ...look, name: canon });
    } else {
      const issues = lines(gh(['api', `repos/${repo}/issues?state=all&labels=${enc(look.name)}&per_page=100`, '--paginate', '--jq', '.[].number']));
      log(`move ${issues.length} issue(s) from "${look.name}" to "${canon}", then delete "${look.name}"`);
      for (const n of issues) {
        if (!DRY) gh(['api', '-X', 'POST', `repos/${repo}/issues/${n}/labels`, '-f', `labels[]=${canon}`]);
      }
      ghApi('DELETE', `repos/${repo}/labels/${enc(look.name)}`);
      byLower.delete(look.name.toLowerCase());
    }
  }
}

// 2. Create or update the wanted set. Case differences are fixed by renaming.
let created = 0;
let updated = 0;
for (const w of wanted) {
  const have = byLower.get(w.name.toLowerCase());
  const similar = !have && bySquash.get(squash(w.name));
  if (similar && !Object.keys(CANON).includes(w.name)) {
    log(`keep "${similar.name}" (same as "${w.name}")`);
    continue;
  }
  if (!have) {
    log(`create "${w.name}"`);
    ghApi('POST', `repos/${repo}/labels`, { name: w.name, color: w.color, description: w.description || '' });
    created++;
  } else if (have.name !== w.name || (UPDATE && (have.color?.toLowerCase() !== w.color.toLowerCase() || (have.description || '') !== (w.description || '')))) {
    log(`update "${have.name}"${have.name !== w.name ? ` -> "${w.name}"` : ''}`);
    // A case-only rename keeps the label's color and description unless --update.
    const fields = UPDATE ? { new_name: w.name, color: w.color, description: w.description || '' } : { new_name: w.name };
    ghApi('PATCH', `repos/${repo}/labels/${enc(have.name)}`, fields);
    updated++;
  }
}
console.log(`\n${repo}: ${created} created, ${updated} updated. Labels you already had kept their colors${UPDATE ? ' (overwritten: --update)' : ''}; labels not in the list were left alone.`);
if (DRY) console.log('Dry run: nothing was changed. Run again with --apply to make these changes.');
