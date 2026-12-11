// The public identity of a build. package.json is the only version authority;
// the commit and build time are handed in by the container build.

/** @param {string | undefined} value */
const commit = (value) =>
  value && /^[0-9a-f]{7,64}$/.test(value) ? value : 'unknown';

/** @param {string | undefined} value */
const timestamp = (value) =>
  value && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value) ? value : null;

/**
 * Only these four fields are ever published: never pass the environment on.
 * @param {{ name: string, version: string }} manifest
 * @param {Record<string, string | undefined>} env
 */
export const releaseMetadata = (manifest, env) => ({
  name: manifest.name,
  version: manifest.version,
  commit: commit(env.REVISION),
  builtAt: timestamp(env.CREATED),
});
