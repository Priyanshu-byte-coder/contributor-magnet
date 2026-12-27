import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

function checkDirectory(dir, recursive = true) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (recursive && entry.isDirectory()) {
      checkDirectory(path);
    } else if (entry.isFile() && entry.name.endsWith('.mjs')) {
      const result = spawnSync(process.execPath, ['--check', path], { stdio: 'inherit' });
      if (result.error) throw result.error;
      if (result.status !== 0) process.exitCode = 1;
    }
  }
}

checkDirectory('.', false);
for (const dir of ['bin', 'scripts', 'skills', 'test']) checkDirectory(dir);
