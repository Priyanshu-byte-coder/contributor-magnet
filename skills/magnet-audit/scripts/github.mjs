// Minimal GitHub REST client. Zero dependencies, Node 18+ (global fetch).
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

let cachedToken;

export function token() {
  if (cachedToken !== undefined) return cachedToken;
  cachedToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || null;
  if (!cachedToken) {
    try {
      cachedToken = execFileSync('gh', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null;
    } catch {
      cachedToken = null;
    }
  }
  return cachedToken;
}

export async function api(path, { accept = 'application/vnd.github+json', raw = false } = {}) {
  const headers = {
    Accept: accept,
    'User-Agent': 'contributor-magnet',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const t = token();
  if (t) headers.Authorization = `Bearer ${t}`;
  const res = await fetch(`https://api.github.com${path}`, { headers });
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text();
    const hint = res.status === 403 && !t ? ' (no token: set GITHUB_TOKEN or run `gh auth login`)' : '';
    throw new Error(`GitHub API ${res.status} on ${path}${hint}: ${body.slice(0, 200)}`);
  }
  return raw ? res.text() : res.json();
}

export async function paginate(path, max = 500) {
  const out = [];
  const sep = path.includes('?') ? '&' : '?';
  for (let page = 1; out.length < max; page++) {
    const batch = await api(`${path}${sep}per_page=100&page=${page}`);
    if (!Array.isArray(batch) || batch.length === 0) break;
    out.push(...batch);
    if (batch.length < 100) break;
  }
  return out.slice(0, max);
}

export function parseRepo(input) {
  if (!input) return null;
  const m = String(input)
    .trim()
    .replace(/\.git$/, '')
    .match(/(?:github\.com[/:])?([\w.-]+)\/([\w.-]+)\/?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}

// Only for the root of a checkout: a subfolder (say examples/app) is not the repo the remote points to.
export function repoFromGitRemote(dir) {
  try {
    const git = (args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (realpathSync(git(['rev-parse', '--show-toplevel'])) !== realpathSync(dir)) return null;
    const url = git(['remote', 'get-url', 'origin']);
    return url.includes('github.com') ? parseRepo(url) : null;
  } catch {
    return null;
  }
}
