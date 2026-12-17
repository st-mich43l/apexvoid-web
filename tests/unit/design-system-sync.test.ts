import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const vendor = 'src/styles/vendor/avds/0.1.0';
const sourceCommit = 'ba046acfb5c546d82e4a687426e5128a1ad4eb4b';
const digest = (bytes: Buffer) =>
  createHash('sha256').update(bytes).digest('hex');

function sourceFixture(): string {
  const root = mkdtempSync(join(tmpdir(), 'avds-source-'));
  const exports = join(root, 'exports');
  const brand = join(root, 'brand/exports');
  mkdirSync(exports, { recursive: true });
  mkdirSync(brand, { recursive: true });
  copyFileSync(`${vendor}/manifest.json`, `${exports}/manifest.json`);
  copyFileSync(`${vendor}/tokens.css`, `${exports}/tokens.css`);
  copyFileSync(`${vendor}/tokens.json`, `${exports}/tokens.json`);
  copyFileSync(`${vendor}/apexvoid-mark.svg`, `${brand}/apexvoid-mark.svg`);
  return root;
}

function check(root: string): void {
  const manifest = readFileSync(join(root, 'exports/manifest.json'));
  execFileSync(
    process.execPath,
    [
      'scripts/sync-design-system.mjs',
      '--check',
      '--from',
      root,
      '--version',
      '0.1.0',
      '--commit',
      sourceCommit,
      '--manifest-sha256',
      digest(manifest),
    ],
    { stdio: 'pipe' },
  );
}

describe('AVDS pinned artifact synchronization', () => {
  it('accepts the exact checked-in snapshot and its provenance', () => {
    const root = sourceFixture();
    try {
      check(root);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('rejects a changed artifact even when the manifest pin is valid', () => {
    const root = sourceFixture();
    try {
      writeFileSync(join(root, 'exports/tokens.css'), '/* changed */\n');
      expect(() => check(root)).toThrow();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('rejects unlisted source files', () => {
    const root = sourceFixture();
    try {
      writeFileSync(join(root, 'exports/unexpected.css'), '/* unexpected */\n');
      expect(() => check(root)).toThrow();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
