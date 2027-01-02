// Loaded only in the merge-chain test's child process via node --import.
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { isDeepStrictEqual } from 'node:util';

const prs = {
  1: { headRefOid: 'sha1', state: 'OPEN', baseRefName: 'main', files: [{ path: 'src/a.js' }] },
  2: { headRefOid: 'sha2', state: 'OPEN', baseRefName: 'main', files: [{ path: 'src/b.js' }] },
  3: { headRefOid: 'sha3', state: 'OPEN', baseRefName: 'main', files: [{ path: '.github/workflows/ci.yml' }] },
  4: { headRefOid: 'sha4', state: 'CLOSED', baseRefName: 'main', files: [{ path: 'src/d.js' }] },
};
const behind = { sha1: 0, sha2: 3, sha3: 0 };

// Only these reads are answered, so a command that changes something ends the run below.
const responses = [
  ...Object.entries(prs).map(([n, pr]) => [
    ['pr', 'view', n, '-R', 'acme/widgets', '--json', 'headRefOid,state,baseRefName,files'], JSON.stringify(pr)]),
  ...Object.entries(behind).map(([sha, count]) => [
    ['api', `repos/acme/widgets/compare/main...${sha}`, '--jq', '.behind_by'], `${count}\n`]),
];

const original = childProcess.execFileSync;
childProcess.execFileSync = (file, ...args) => {
  if (file !== 'gh') return original(file, ...args);
  const match = responses.find(([expected]) => isDeepStrictEqual(args[0], expected));
  if (match) return match[1];

  // merge-chain catches gh failures, so a thrown error would go unnoticed.
  console.error('Unexpected gh command:', JSON.stringify(args[0]));
  process.exit(2);
};
syncBuiltinESMExports();
