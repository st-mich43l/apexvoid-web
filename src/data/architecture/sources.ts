/**
 * The revision of each repository that the diagrams were checked against.
 * docs/architecture-sources.md records what was read and what was left out.
 */
import type { Source } from './types';

export const verifiedOn = '2026-12-16';

export const commits = {
  'apexvoid-web':
    'aa57a326dd1429e04bf43a01370fa9354a9f02da4f5235deaf770b6ea7e9dce4',
  portfolio: '0c9bdf7b54141a499e3b74be9b2c93791733b0c1',
  'apexvoid-trading-bot': '80826c912775b8472d640337d92aa633f698324c',
  'apexvoid-trading': '8653f5bff015cac3ce1342d2e65f2e475b84e290',
  'apexvoid-ledger': '67ca22b7a6959cce2c077ca26b56ceb2baa70258',
  'apexvoid-occult': 'e8fe973be46be1a41dea6ad7b7e1546d90e0148f',
  'apexvoid-photobooth': '821c160d72e6665c952087920d75b3bc8fffcfed',
  'ansible-library': 'd08eee52e7cbae48827c5fb54d102dc30a605257',
  'action-library': '23b1dd232bc15613c7c4d56861638c47dda68dee',
  'apexvoid-routing': '92a50afcfd986d34c3f13cbbc1f2b28b5cdc8c55',
} as const;

export const source = (
  repo: keyof typeof commits,
  ...files: string[]
): Source => ({ repo, commit: commits[repo], files });
