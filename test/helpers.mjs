// Test helpers: pull the github-script body out of a workflow and run it against a fake GitHub.
import { readFileSync } from 'node:fs';

export function extractScripts(yamlText) {
  const lines = yamlText.split('\n');
  const scripts = [];
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(\s*)script:\s*\|\s*$/);
    if (!m) continue;
    const base = m[1].length;
    const body = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      const l = lines[j];
      if (l.trim() === '') { body.push(''); continue; }
      if (l.match(/^(\s*)/)[1].length <= base) break;
      body.push(l);
    }
    const indent = Math.min(...body.filter((l) => l.trim()).map((l) => l.match(/^(\s*)/)[1].length));
    scripts.push(body.map((l) => l.slice(indent)).join('\n'));
    i = j - 1;
  }
  return scripts;
}

export function extractEnv(yamlText) {
  const env = {};
  const m = yamlText.match(/\n([ \t]*)env:\n([\s\S]*?)\n\1with:/);
  if (!m) return env;
  const lines = m[2].split('\n');
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^\s*([A-Z_]+):\s*(\|)?\s*("([^"]*)")?/);
    if (!kv) continue;
    if (kv[2] === '|') {
      const indent = lines[i].match(/^(\s*)/)[1].length;
      const block = [];
      while (i + 1 < lines.length && lines[i + 1].match(/^(\s*)/)[1].length > indent) block.push(lines[++i].trim());
      env[kv[1]] = block.join('\n');
    } else {
      env[kv[1]] = kv[4] ?? '';
    }
  }
  return env;
}

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

// actions/github-script passes these names into every script, so a script that declares one of
// them (const glob = ...) throws a SyntaxError at startup. Compiling with them catches that here.
const INJECTED = ['require', '__original_require__', 'octokit', 'getOctokit', 'exec', 'glob', 'io', 'fetch'];

export function compile(script) {
  return new AsyncFunction('github', 'context', 'core', 'process', ...INJECTED, script);
}

export function loadWorkflow(path) {
  const text = readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
  return { text, script: extractScripts(text)[0], env: extractEnv(text) };
}

// A fake Octokit that records writes. `data` seeds what reads return.
export function fakeGitHub(data = {}) {
  const calls = [];
  const rec = (name, ret) => async (params) => {
    calls.push({ name, params });
    return { data: typeof ret === 'function' ? ret(params) : ret };
  };
  const rest = {
    issues: {
      get: rec('issues.get', (p) => data.issues?.[p.issue_number] ?? { state: 'open', labels: [], assignees: [] }),
      createComment: rec('issues.createComment', {}),
      addAssignees: rec('issues.addAssignees', {}),
      removeAssignees: rec('issues.removeAssignees', {}),
      addLabels: rec('issues.addLabels', {}),
      removeLabel: rec('issues.removeLabel', {}),
      listForRepo: rec('issues.listForRepo', (p) => (data.listForRepo ? data.listForRepo(p) : [])),
      listComments: rec('issues.listComments', data.comments ?? []),
      create: rec('issues.create', {}),
    },
    search: { issuesAndPullRequests: rec('search', (p) => data.search?.(p) ?? { total_count: 0, items: [] }) },
    repos: {
      get: rec('repos.get', data.repo ?? { default_branch: 'main', has_discussions: true }),
      createCommitStatus: rec('repos.createCommitStatus', {}),
      getCollaboratorPermissionLevel: rec('repos.perm', { permission: 'read' }),
      listCollaborators: rec('repos.listCollaborators', data.collaborators ?? []),
    },
    pulls: { listFiles: rec('pulls.listFiles', data.files ?? []) },
  };
  return {
    calls,
    rest,
    paginate: async (fn, params) => (typeof fn === 'function' ? (await fn(params)).data : []),
    request: async () => { throw new Error('404'); },
  };
}

export const fakeCore = () => ({ info() {}, warning() {}, notice() {} });
