import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import manifest from '../../package.json';
import * as ecosystem from '../../scripts/ecosystem-health.mjs';
import { products, visibleProducts } from '../../src/data/products';
import { releaseMetadata } from '../../src/lib/release.mjs';

describe('release metadata', () => {
  const sha = 'a'.repeat(40);
  it('publishes four public fields, with the version from package.json', () => {
    expect(
      releaseMetadata(manifest, {
        REVISION: sha,
        CREATED: '2026-01-02T03:04:05Z',
        ANSIBLE_VAULT_PASSWORD: 'never',
      }),
    ).toEqual({
      name: 'apexvoid-web',
      version: manifest.version,
      commit: sha,
      builtAt: '2026-01-02T03:04:05Z',
    });
  });
  it('publishes nothing that is not a commit or a timestamp', () => {
    for (const value of [undefined, '', 'main', 'abc 123', '<script>'])
      expect(
        releaseMetadata(manifest, { REVISION: value, CREATED: value }),
      ).toMatchObject({ commit: 'unknown', builtAt: null });
  });
});

describe('ecosystem health around a release', () => {
  const { classify, probe } = ecosystem;
  it('blames the release only for a product that was healthy before', () => {
    expect(classify('healthy', 'healthy')).toBe('healthy');
    expect(classify('unhealthy', 'unhealthy')).toBe('already unhealthy');
    expect(classify('healthy', 'unhealthy')).toBe('newly unhealthy');
    expect(classify('unhealthy', 'healthy')).toBe('recovered');
    for (const [before, after] of [
      ['healthy', 'indeterminate'],
      ['indeterminate', 'unhealthy'],
      [undefined, 'unhealthy'],
    ])
      expect(
        classify(before as 'healthy' | undefined, after as 'healthy'),
      ).toBe('indeterminate');
  });
  it('tells a bad answer from no answer', async () => {
    const server = createServer((request, response) => {
      if (request.url === '/hang') return;
      response.statusCode = request.url === '/' ? 200 : 502;
      response.end();
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const once = { attempts: 1, timeout: 200 };
    expect((await probe(`${base}/`, once)).health).toBe('healthy');
    expect(await probe(`${base}/down`, once)).toEqual({
      health: 'unhealthy',
      detail: 'HTTP 502',
    });
    expect((await probe(`${base}/hang`, once)).health).toBe('indeterminate');
    server.closeAllConnections();
    server.close();
  });
  it('watches exactly the published products', () => {
    expect(ecosystem.products).toEqual(
      visibleProducts(products).map((product) => `${product.website}/`),
    );
  });
});
