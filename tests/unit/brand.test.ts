import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MARK_PATH } from '../../src/lib/brand/mark';

describe('brand geometry', () => {
  it('is the same path in the lockup, the favicon and the mark exports', () => {
    for (const file of [
      'public/favicon.svg',
      'public/brand/apexvoid-mark.svg',
      'public/brand/apexvoid-mark-dark.svg',
      'public/brand/apexvoid-mark-light.svg',
    ])
      expect(readFileSync(file, 'utf8'), file).toContain(`d="${MARK_PATH}"`);
  });
});
