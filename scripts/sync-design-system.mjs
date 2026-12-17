import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const args = process.argv.slice(2);
const option = (name) => {
  const index = args.indexOf(name);
  return index < 0 ? undefined : args[index + 1];
};
const mode = args.includes('--sync')
  ? 'sync'
  : args.includes('--check')
    ? 'check'
    : null;
const source = resolve(option('--from') ?? '');
const version = option('--version');
const commit = option('--commit');
const expectedManifestSha = option('--manifest-sha256');
const allowedOptions = new Set([
  '--check',
  '--sync',
  '--from',
  '--version',
  '--commit',
  '--manifest-sha256',
]);
if (args.some((arg) => arg.startsWith('--') && !allowedOptions.has(arg))) {
  console.error('Unknown synchronization option');
  process.exit(2);
}
if (
  !mode ||
  !option('--from') ||
  !version ||
  !/^[\da-f]{40}(?:[\da-f]{24})?$/i.test(commit ?? '') ||
  !/^[\da-f]{64}$/i.test(expectedManifestSha ?? '')
) {
  console.error(
    'Usage: node scripts/sync-design-system.mjs (--check|--sync) --from <source-repo> --version <version> --commit <40-or-64-char-sha> --manifest-sha256 <sha256>',
  );
  process.exit(2);
}

const safeFile = (path) => {
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.isSymbolicLink())
    throw new Error(`Unsafe artifact path: ${path}`);
  return readFileSync(path);
};
const safeDirectory = (path) => {
  const stat = lstatSync(path);
  if (!stat.isDirectory() || stat.isSymbolicLink())
    throw new Error(`Unsafe artifact directory: ${path}`);
};
safeDirectory(source);
safeDirectory(join(source, 'exports'));
safeDirectory(join(source, 'brand'));
safeDirectory(join(source, 'brand/exports'));
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const manifestPath = join(source, 'exports/manifest.json');
const manifestBytes = safeFile(manifestPath);
if (digest(manifestBytes) !== expectedManifestSha)
  throw new Error('AVDS manifest checksum does not match the approved pin');
const manifest = JSON.parse(manifestBytes.toString('utf8'));
const expectedFiles = {
  'exports/tokens.css': 'exports/tokens.css',
  'exports/tokens.json': 'exports/tokens.json',
  'brand/exports/apexvoid-mark.svg': 'brand/exports/apexvoid-mark.svg',
};
if (
  manifest.name !== '@apexvoid/design-system' ||
  manifest.version !== version ||
  Object.keys(manifest.files ?? {})
    .sort()
    .join() !== Object.keys(expectedFiles).sort().join()
)
  throw new Error('Unexpected AVDS package, version, or file list');
if (
  readdirSync(join(source, 'exports')).sort().join() !==
  'manifest.json,tokens.css,tokens.json'
)
  throw new Error('Unexpected files in AVDS exports directory');
if (
  readdirSync(join(source, 'brand/exports')).sort().join() !==
  'apexvoid-mark.svg'
)
  throw new Error('Unexpected files in AVDS brand exports directory');

const contents = new Map();
for (const [artifact, relative] of Object.entries(expectedFiles)) {
  const bytes = safeFile(join(source, relative));
  if (digest(bytes) !== manifest.files[artifact])
    throw new Error(`AVDS artifact checksum mismatch: ${artifact}`);
  contents.set(artifact, bytes);
}
const tokens = JSON.parse(contents.get('exports/tokens.json').toString('utf8'));
if (tokens.$schemaVersion !== manifest.schemaVersion)
  throw new Error('Token schema does not match the artifact manifest');

const target = 'src/styles/vendor/avds/0.1.0';
const targetFiles = new Map([
  ['exports/tokens.css', join(target, 'tokens.css')],
  ['exports/tokens.json', join(target, 'tokens.json')],
  ['brand/exports/apexvoid-mark.svg', join(target, 'apexvoid-mark.svg')],
  ['exports/manifest.json', join(target, 'manifest.json')],
]);
const manifestHash = digest(manifestBytes);
const consumerVersion = JSON.parse(
  readFileSync('package.json', 'utf8'),
).version;
const provenance = `# AVDS snapshot provenance

- Source repository: \`st-mich43l/apexvoid-design-system\`
- Candidate version: \`${version}\`
- Candidate source revision: \`${commit}\` (not independently verified)
- Manifest SHA-256: \`${manifestHash}\`
- Token schema: \`${manifest.schemaVersion}\`
- Consumer version: \`${consumerVersion}\`
- Canonical release verification: Not established
- Normalization: None; imported files are copied byte-for-byte

The candidate pin must be reviewed against the canonical repository release before use. This script validates local structure and checksums; it does not establish repository ownership, that the artifacts exist at the recorded revision, or release authenticity.
`;
targetFiles.set('provenance', join(target, 'PROVENANCE.md'));

if (mode === 'check') {
  for (const [artifact, path] of targetFiles) {
    if (lstatSync(path).isSymbolicLink())
      throw new Error(`Unsafe consumer artifact path: ${path}`);
    const expected =
      artifact === 'provenance'
        ? Buffer.from(provenance)
        : artifact === 'exports/manifest.json'
          ? manifestBytes
          : contents.get(artifact);
    if (!expected || digest(readFileSync(path)) !== digest(expected))
      throw new Error(`Consumer snapshot is stale: ${path}`);
  }
  console.log(
    `Verified AVDS ${version} from ${commit}; manifest ${manifestHash}`,
  );
} else {
  for (const path of targetFiles.values()) {
    try {
      if (lstatSync(path).isSymbolicLink())
        throw new Error(`Unsafe consumer artifact path: ${path}`);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  for (const [artifact, path] of targetFiles) {
    mkdirSync(dirname(path), { recursive: true });
    const temp = `${path}.tmp`;
    rmSync(temp, { force: true });
    const bytes =
      artifact === 'provenance'
        ? provenance
        : artifact === 'exports/manifest.json'
          ? manifestBytes
          : contents.get(artifact);
    writeFileSync(temp, bytes);
    renameSync(temp, path);
  }
  console.log(
    `Synced AVDS ${version} from ${commit}; manifest ${manifestHash}`,
  );
}
