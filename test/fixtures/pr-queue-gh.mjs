// Loaded only in the pr-queue test's child process via node --import.
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { isDeepStrictEqual } from 'node:util';

const pr = {
  number: 17,
  title: 'Add a useful widget',
  author: { login: 'contributor-one', is_bot: false },
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
  isDraft: false,
  mergeable: 'MERGEABLE',
  reviewDecision: '',
  statusCheckRollup: [],
  labels: [],
  additions: 3,
  deletions: 1,
  body: '',
  headRefOid: 'abc123',
  comments: [],
  reviews: [],
  latestReviews: [],
};

const responses = [
  [['pr', 'list', '-R', 'acme/widgets', '--state', 'open', '--limit', '200', '--json',
    'number,title,author,createdAt,updatedAt,isDraft,mergeable,reviewDecision,statusCheckRollup,labels,additions,deletions,body,headRefOid,comments,reviews,latestReviews'],
    JSON.stringify([pr])],
  [['api', 'repos/acme/widgets/collaborators?per_page=100', '--paginate', '--jq', '.[] | select(.permissions.push) | .login'], ''],
  [['api', 'repos/acme/widgets/actions/runs?head_sha=abc123&status=action_required', '--jq', '.total_count'], '0\n'],
];

const original = childProcess.execFileSync;
childProcess.execFileSync = (file, ...args) => {
  if (file !== 'gh') return original(file, ...args);
  const match = responses.find(([expected]) => isDeepStrictEqual(args[0], expected));
  if (match) return match[1];

  // The CLI catches some gh failures, so a thrown error could go unnoticed.
  console.error('Unexpected gh command:', JSON.stringify(args[0]));
  process.exit(2);
};
syncBuiltinESMExports();
