import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const lint = fileURLToPath(new URL('../scripts/lint.mjs', import.meta.url));

test('lint checks nested modules in each directory without running them', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'magnet-lint-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = () => spawnSync(process.execPath, [lint], { cwd, encoding: 'utf8' });
  const files = ['bin', 'skills', 'test'].map((dir) => {
    const nested = join(cwd, dir, 'nested directory');
    mkdirSync(nested, { recursive: true });
    writeFileSync(join(nested, 'notes.txt'), 'invalid syntax');
    const file = join(nested, 'example.mjs');
    writeFileSync(file, 'throw new Error("must not execute");');
    return file;
  });
  const valid = run();
  assert.equal(valid.status, 0, valid.stderr);
  for (const file of files) {
    writeFileSync(file, 'const broken = ;');
    const result = run();
    assert.equal(result.status, 1);
    assert.match(result.stderr, /example\.mjs/);
    writeFileSync(file, 'export default 1;');
  }
});
