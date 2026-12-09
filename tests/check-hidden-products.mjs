import {
  mkdtempSync,
  cpSync,
  symlinkSync,
  appendFileSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const dir = mkdtempSync(join(tmpdir(), 'apexvoid-privacy-'));
const sentinel = 'APEXVOID_HIDDEN_PRODUCT_SENTINEL_827c4';
try {
  for (const item of [
    'src',
    'public',
    'astro.config.mjs',
    'tsconfig.json',
    'package.json',
  ]) {
    cpSync(resolve(item), join(dir, item), { recursive: true });
  }
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'), 'dir');
  appendFileSync(
    join(dir, 'src/data/products.ts'),
    `\nproducts.push({name: '${sentinel}', category: '${sentinel}', description: '${sentinel}', visible: false});\n`,
  );
  const build = spawnSync(
    process.execPath,
    [resolve('node_modules/astro/bin/astro.mjs'), 'build'],
    {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, SITE_ENV: 'preview', SITE_URL: '' },
    },
  );
  if (build.status !== 0)
    throw new Error(`Fixture build failed: ${build.stderr || build.stdout}`);
  function inspect(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) inspect(path);
      else if (readFileSync(path).includes(sentinel))
        throw new Error(`Hidden product leaked into ${path}`);
    }
  }
  inspect(join(dir, 'dist'));
  console.log('Hidden product data is absent from the generated public files.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
