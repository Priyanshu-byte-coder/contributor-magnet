// File access for the audit: a local checkout or a GitHub repo read through the API.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { api } from './github.mjs';

const SKIP_DIRS = new Set([
  '.git', 'node_modules', 'dist', 'build', 'out', '.next', 'vendor', 'target', '.venv', 'venv',
  '__pycache__', 'coverage', '.turbo', '.cache', 'bower_components', '.gradle', 'Pods',
]);
const MAX_FILES = 20000;

export function localFiles(root) {
  const paths = [];
  const walk = (dir) => {
    if (paths.length >= MAX_FILES) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (paths.length >= MAX_FILES) return;
      const full = join(dir, e.name);
      if (e.isDirectory()) {
        if (!SKIP_DIRS.has(e.name)) walk(full);
      } else if (e.isFile()) {
        paths.push(relative(root, full).split(sep).join('/'));
      }
    }
  };
  walk(root);
  return withVirtual({
    kind: 'local',
    list: () => paths,
    read: (p) => {
      try {
        const full = join(root, p);
        if (statSync(full).size > 2_000_000) return null;
        return readFileSync(full, 'utf8');
      } catch {
        return null;
      }
    },
  });
}

// Lets the audit add files that live elsewhere, like CONTRIBUTING.md inherited from an org's .github repo.
function withVirtual(provider) {
  const virtual = new Map();
  const { list, read } = provider;
  return Object.assign(provider, {
    list: () => [...list(), ...[...virtual.keys()].filter((p) => !list().includes(p))],
    read: (p) => (virtual.has(p) ? virtual.get(p) : read(p)),
    addVirtual: (p, text) => virtual.set(p, text),
  });
}

export async function remoteFiles({ owner, repo }, branch) {
  const tree = await api(`/repos/${owner}/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`);
  const paths = (tree?.tree || [])
    .filter((t) => t.type === 'blob')
    .map((t) => t.path)
    .filter((p) => !p.split('/').some((part) => SKIP_DIRS.has(part)))
    .slice(0, MAX_FILES);
  const cache = new Map();
  return withVirtual({
    kind: 'remote',
    list: () => paths,
    // Remote reads are async; checks call prefetch() first for the files they need.
    read: (p) => (cache.has(p) ? cache.get(p) : null),
    async prefetch(wanted) {
      await Promise.all(
        wanted
          .filter((p) => paths.includes(p) && !cache.has(p))
          .map(async (p) => {
            try {
              const text = await api(`/repos/${owner}/${repo}/contents/${p.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`, {
                accept: 'application/vnd.github.raw+json',
                raw: true,
              });
              cache.set(p, text);
            } catch {
              cache.set(p, null);
            }
          }),
      );
    },
  });
}

// Files the checks read. Remote mode prefetches exactly these.
export function interestingFiles(files) {
  const list = files.list();
  const want = list.filter((p) => {
    const name = p.split('/').pop();
    const depth = p.split('/').length;
    if (depth <= 2 && /^(readme|contributing|code_of_conduct|security|development|hacking)(\.[a-z]+)?$/i.test(name)) return true;
    if (/^\.github\/(workflows\/[^/]+\.ya?ml|ISSUE_TEMPLATE\/config\.ya?ml|FUNDING\.ya?ml|pull_request_template\.md)$/i.test(p)) return true;
    return p === 'package.json';
  });
  return want.slice(0, 80);
}
