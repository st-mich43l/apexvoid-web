// Observes the other ApexVoid products around a website release. Their health
// is reported, and only a failure that appeared during the release is fatal:
// an outage that was there before is not this release's to block on.
//
//   node scripts/ecosystem-health.mjs snapshot before.json
//   node scripts/ecosystem-health.mjs compare before.json
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { pathToFileURL } from 'node:url';

export const products = [
  'https://fate.apexvoid.net/',
  'https://trading.apexvoid.net/',
  'https://ledger.apexvoid.net/',
  'https://photobooth.apexvoid.net/',
];

/** @typedef {'healthy' | 'unhealthy' | 'indeterminate'} Health */

/**
 * `indeterminate` means no answer at all, which says nothing certain about the
 * product: the runner's own network can fail the same way.
 * @returns {Promise<{ health: Health, detail: string }>}
 */
export async function probe(url, { attempts = 3, timeout = 10_000 } = {}) {
  let result = { health: /** @type {Health} */ ('indeterminate'), detail: '' };
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeout),
      });
      await response.arrayBuffer();
      result = {
        health: response.status === 200 ? 'healthy' : 'unhealthy',
        detail: `HTTP ${response.status}`,
      };
    } catch (error) {
      result = { health: 'indeterminate', detail: error.name };
    }
    if (result.health === 'healthy') break;
    if (attempt < attempts - 1)
      await new Promise((done) => setTimeout(done, 2000));
  }
  return result;
}

/** @param {Health | undefined} before @param {Health} after */
export function classify(before, after) {
  if (after === 'healthy')
    return before === 'unhealthy' ? 'recovered' : 'healthy';
  if (after === 'unhealthy') {
    if (before === 'healthy') return 'newly unhealthy';
    if (before === 'unhealthy') return 'already unhealthy';
  }
  return 'indeterminate';
}

async function main([command, file]) {
  if (!['snapshot', 'compare'].includes(command) || !file) {
    console.error('Usage: ecosystem-health.mjs snapshot|compare FILE');
    process.exit(2);
  }
  const now = Object.fromEntries(
    await Promise.all(products.map(async (url) => [url, await probe(url)])),
  );
  const before =
    command === 'compare' && existsSync(file)
      ? JSON.parse(readFileSync(file, 'utf8'))
      : {};
  if (command === 'snapshot') writeFileSync(file, JSON.stringify(now, null, 2));

  const rows = products.map((url) => {
    const state =
      command === 'compare'
        ? classify(before[url]?.health, now[url].health)
        : now[url].health;
    return { url, state, detail: now[url].detail };
  });
  const lines = [
    `### Product ecosystem ${command === 'compare' ? 'after' : 'before'} release`,
    '',
    '| Product | State | Detail |',
    '| --- | --- | --- |',
    ...rows.map((row) => `| ${row.url} | ${row.state} | ${row.detail} |`),
  ];
  console.log(lines.join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);

  for (const row of rows) {
    if (row.state === 'newly unhealthy')
      console.log(
        `::error::${row.url} was healthy before this release and now returns ${row.detail}`,
      );
    else if (!['healthy', 'recovered'].includes(row.state))
      console.log(`::warning::${row.url} is ${row.state} (${row.detail})`);
  }
  if (rows.some((row) => row.state === 'newly unhealthy')) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  await main(process.argv.slice(2));
