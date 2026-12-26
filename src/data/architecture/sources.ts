/**
 * The revision of each repository that the diagrams were checked against.
 * docs/architecture-sources.md records what was read and what was left out.
 */
import type { Source } from './types';

export const verifiedOn = '2026-12-26';

export const commits = {
  'apexvoid-web':
    '270c765e8518aa49a7afee60bcd4a6dd5b84f7aa5595bf9f1bfd045dd22b1885',
  portfolio: '0c9bdf7b54141a499e3b74be9b2c93791733b0c1',
  'apexvoid-trading-bot': 'c7828a6e28ba4fe77c2f341066758afb3716a832',
  'apexvoid-trading': '6fb093389db9549ee39eb9885b640f7aa1ae3c9e',
  'apexvoid-ledger': '67ca22b7a6959cce2c077ca26b56ceb2baa70258',
  'apexvoid-occult': 'c1f68b7ce4d7db5fe6a346eabdbc390b238f7195',
  'apexvoid-photobooth': '821c160d72e6665c952087920d75b3bc8fffcfed',
  'ansible-library': '2105fb8162cc6e4064ca17f3c4e4757e0aa6f851',
  'action-library': '23b1dd232bc15613c7c4d56861638c47dda68dee',
  'apexvoid-routing': '92a50afcfd986d34c3f13cbbc1f2b28b5cdc8c55',
} as const;

export const source = (
  repo: keyof typeof commits,
  ...files: string[]
): Source => ({ repo, commit: commits[repo], files });
