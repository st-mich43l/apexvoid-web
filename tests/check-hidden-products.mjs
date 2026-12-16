import {
  mkdtempSync,
  cpSync,
  symlinkSync,
  appendFileSync,
  writeFileSync,
  readdirSync,
  readFileSync,
  rmSync,
  existsSync,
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
    `\nproducts.push({...products[0], id: '${sentinel}', name: '${sentinel}', visibility: 'private'}); products.push({...products[0], id: '${sentinel}', name: '${sentinel}', visibility: 'archived'}); products.push({...products[0], id: '${sentinel}', name: '${sentinel}', visibility: 'unlisted'}); products.find((p) => p.slug === 'fate')!.visibility = 'private';\n`,
  );
  appendFileSync(
    join(dir, 'src/data/updates.ts'),
    `\nupdates.push({slug: '${sentinel}', published: '2026-01-01', visibility: 'draft', content: {en: {title:'${sentinel}', summary:'${sentinel}', body:'${sentinel}'}, vi: {title:'${sentinel}', summary:'${sentinel}', body:'${sentinel}'}}});\n`,
  );
  appendFileSync(
    join(dir, 'src/data/updates.ts'),
    `\nupdates.push({slug: 'fixture-update', published: '2026-01-01', visibility: 'public', content: {en: {title:'Fixture update', summary:'Fixture summary', body:'Fixture body'}, vi: {title:'Tin thử nghiệm', summary:'Tóm tắt thử nghiệm', body:'Nội dung thử nghiệm'}}});\n`,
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
      // A real product made private takes its architecture with it.
      else if (
        /Calculation Core|architecture-fate/.test(readFileSync(path, 'utf8'))
      )
        throw new Error(`Private architecture leaked into ${path}`);
    }
  }
  inspect(join(dir, 'dist'));
  for (const path of [
    'updates/index.html',
    'updates/fixture-update/index.html',
    'vi/updates/index.html',
    'vi/updates/fixture-update/index.html',
  ]) {
    if (!existsSync(join(dir, 'dist', path)))
      throw new Error(`Published update route missing: ${path}`);
  }
  // A private field in the founder snapshot stops the build altogether.
  const snapshot = join(dir, 'src/data/founder/profile.snapshot.json');
  const profile = JSON.parse(readFileSync(snapshot, 'utf8'));
  writeFileSync(
    snapshot,
    JSON.stringify({ ...profile, privatePhone: sentinel }),
  );
  rmSync(join(dir, 'dist'), { recursive: true, force: true });
  const refused = spawnSync(
    process.execPath,
    [resolve('node_modules/astro/bin/astro.mjs'), 'build'],
    {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, SITE_ENV: 'preview', SITE_URL: '' },
    },
  );
  if (refused.status === 0)
    throw new Error('A snapshot with an unknown field was built');
  if (!`${refused.stdout}${refused.stderr}`.includes('privatePhone'))
    throw new Error(`Build failed for another reason: ${refused.stderr}`);
  console.log('Hidden product data is absent from the generated public files.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
