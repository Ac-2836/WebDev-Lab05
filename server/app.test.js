// @vitest-environment node
import { once } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from './app.js';

// Production shape (H3.3): one origin serves the API and the client build.
let server;
let base;

beforeAll(async () => {
  const dist = mkdtempSync(join(tmpdir(), 'lab5-dist-'));
  writeFileSync(join(dist, 'index.html'), '<!doctype html><title>app</title>');
  writeFileSync(join(dist, 'llms.txt'), '# llms');
  server = createApp({ clientOrigin: 'https://x.test', staticDir: dist })
    .listen(0);
  await once(server, 'listening');
  base = `http://localhost:${server.address().port}`;
});

afterAll(() => server.close());

describe('production app', () => {
  it('answers the health check', async () => {
    const res = await fetch(`${base}/api/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('serves the client build and static files', async () => {
    const page = await fetch(`${base}/?tab=reels`);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('<title>app</title>');
    expect(await (await fetch(`${base}/llms.txt`)).text()).toBe('# llms');
  });

  it('answers unknown API paths with JSON 404', async () => {
    const res = await fetch(`${base}/api/nope`);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'Not found' });
  });
});
