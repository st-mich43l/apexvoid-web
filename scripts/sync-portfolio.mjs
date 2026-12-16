// Copies the portfolio's public profile and portrait from one commit into this
// repository, for review. The only step that needs the network; builds never do.
//
//   pnpm sync:portfolio -- --ref <40-character commit>
//   pnpm sync:portfolio -- --ref <commit> --from ../portfolio
import { Buffer } from 'node:buffer';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { founderProfileSchema } from '../src/data/founder/profile-schema.ts';

const repository = 'st-mich43l/portfolio';
const artifact = 'frontend/contract/public-profile.json';
const portrait = 'frontend/src/assets/images/portrait.webp';
const directory = 'src/data/founder';

const option = (name) => {
  const at = process.argv.indexOf(name);
  return at === -1 ? undefined : process.argv[at + 1];
};
const ref = option('--ref');
const from = option('--from');
// A branch or tag can move, so only a full commit hash is accepted.
if (!/^[0-9a-f]{40}$/.test(ref ?? ''))
  throw new Error('Usage: pnpm sync:portfolio -- --ref <40-character commit>');

async function read(path) {
  if (from)
    return execFileSync('git', ['-C', from, 'show', `${ref}:${path}`], {
      maxBuffer: 8 * 1024 * 1024,
    });
  const url = `https://raw.githubusercontent.com/${repository}/${ref}/${path}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return Buffer.from(await response.arrayBuffer());
}
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

const [profile, image] = await Promise.all([read(artifact), read(portrait)]);
const parsed = founderProfileSchema.parse(JSON.parse(profile.toString()));

const snapshot = `${directory}/profile.snapshot.json`;
const previous = await readFile(snapshot, 'utf8').then(JSON.parse, () => ({}));
const changed = Object.keys(parsed).filter(
  (key) => JSON.stringify(parsed[key]) !== JSON.stringify(previous[key]),
);

await writeFile(snapshot, profile);
await writeFile('src/assets/founder/portrait.webp', image);
await writeFile(
  `${directory}/provenance.json`,
  `${JSON.stringify(
    {
      source: `https://github.com/${repository}`,
      commit: ref,
      schemaVersion: parsed.schemaVersion,
      artifact,
      sha256: sha256(profile),
      portrait: {
        path: portrait,
        sha256: sha256(image),
        owner: parsed.identity.displayName,
      },
      syncedOn: new Date().toISOString().slice(0, 10),
    },
    null,
    2,
  )}\n`,
);
console.log(`Synced ${repository}@${ref.slice(0, 12)}`);
console.log(`Changed: ${changed.join(', ') || 'nothing'}`);
console.log('Review the diff before committing it.');
