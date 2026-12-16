import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { founder } from '../../src/data/founder';
import {
  founderProfileSchema,
  supportedProfileVersion,
} from '../../src/data/founder/profile-schema';
import provenance from '../../src/data/founder/provenance.json';

const sha256 = (path: string) =>
  createHash('sha256').update(readFileSync(path)).digest('hex');
// Deliberately untyped: these cases build values the type forbids.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = Record<string, any>;
const accepts = (change: (value: Loose) => void) => {
  const value = structuredClone(founder) as Loose;
  change(value);
  return founderProfileSchema.safeParse(value).success;
};

describe('founder profile snapshot', () => {
  it('is the file its provenance names', () => {
    expect(sha256('src/data/founder/profile.snapshot.json')).toBe(
      provenance.sha256,
    );
    expect(sha256('src/assets/founder/portrait.webp')).toBe(
      provenance.portrait.sha256,
    );
    expect(provenance.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(provenance.schemaVersion).toBe(supportedProfileVersion);
    expect(provenance.source).toBe('https://github.com/st-mich43l/portfolio');
    expect(founder.schemaVersion).toBe(supportedProfileVersion);
  });

  it('refuses unknown fields and unsupported versions', () => {
    expect(accepts(() => {})).toBe(true);
    expect(accepts((v) => (v.phone = 'x'))).toBe(false);
    expect(accepts((v) => (v.identity.email = 'x'))).toBe(false);
    expect(accepts((v) => (v.featuredProjects[0].repository = 'x'))).toBe(
      false,
    );
    expect(accepts((v) => (v.schemaVersion = '3.0.0'))).toBe(false);
  });

  it('refuses a missing language', () => {
    expect(accepts((v) => delete v.localized.vi)).toBe(false);
    expect(accepts((v) => delete v.metrics[0].context.vi)).toBe(false);
    expect(accepts((v) => (v.capabilities[0].name.vi = ''))).toBe(false);
  });

  it('refuses contact details and unapproved addresses', () => {
    for (const value of ['reach me at someone@invalid.test', 'call 0900000000'])
      expect(
        accepts((v) => (v.localized.en.introduction = value)),
        value,
      ).toBe(false);
    for (const url of [
      'http://mich43l.pro/',
      'javascript:alert(1)',
      'https://internal.invalid/',
      'https://user:pass@github.com/x',
    ])
      expect(
        accepts((v) => (v.professionalLinks[0].url = url)),
        url,
      ).toBe(false);
    expect(
      accepts((v) => (v.localized.en.profileUrl = 'https://github.com/x')),
    ).toBe(false);
  });

  it('can only be synced from a full commit hash', () => {
    const run = spawnSync(
      process.execPath,
      ['scripts/sync-portfolio.mjs', '--ref', 'master'],
      { encoding: 'utf8' },
    );
    expect(run.status).not.toBe(0);
    expect(run.stderr).toContain('40-character commit');
  });
});
