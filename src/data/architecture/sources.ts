/**
 * The revision of each repository that the diagrams were checked against.
 * docs/architecture-sources.md records what was read and what was left out.
 */
import type { Source } from './types';

export const verifiedOn = '2026-12-17';

export const commits = {
  'apexvoid-web':
    'a2611d3c25f0e34f307aa5e00abea61185a12dcf4776220e2efb551e12d4924a',
  portfolio: '0c9bdf7b54141a499e3b74be9b2c93791733b0c1',
  'apexvoid-trading-bot': '07de8001eac5e38c4c1d01d2e66f1b731ccfc279',
  'apexvoid-trading': '6fb093389db9549ee39eb9885b640f7aa1ae3c9e',
  'apexvoid-ledger': '67ca22b7a6959cce2c077ca26b56ceb2baa70258',
  'apexvoid-occult': '900056c68896bb6499e02b076956e81f2c6a43ac',
  'apexvoid-photobooth': '821c160d72e6665c952087920d75b3bc8fffcfed',
  'ansible-library': 'd08eee52e7cbae48827c5fb54d102dc30a605257',
  'action-library': '23b1dd232bc15613c7c4d56861638c47dda68dee',
  'apexvoid-routing': '92a50afcfd986d34c3f13cbbc1f2b28b5cdc8c55',
} as const;

export const source = (
  repo: keyof typeof commits,
  ...files: string[]
): Source => ({ repo, commit: commits[repo], files });
