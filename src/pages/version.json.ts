import manifest from '../../package.json';
import { releaseMetadata } from '../lib/release.mjs';

export function GET() {
  return new Response(
    `${JSON.stringify(releaseMetadata(manifest, process.env))}\n`,
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
}
