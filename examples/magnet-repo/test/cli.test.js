const { test } = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');

test('prints usage and exits 1 without a URL', () => {
  const r = spawnSync(process.execPath, [join(__dirname, '..', 'src', 'index.js')], { encoding: 'utf8' });
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /usage: tinyurl <url>/);
});
