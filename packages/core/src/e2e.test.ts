import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createServer, type Server } from 'node:http';
import { check } from './index.js';

const pages: Record<string, string> = {
  '/en/about': `<!DOCTYPE html><html><head>
    <link rel="alternate" hreflang="en" href="http://HOST/en/about">
    <link rel="alternate" hreflang="ko" href="http://HOST/ko/about">
    <link rel="alternate" hreflang="x-default" href="http://HOST/en/about">
    <link rel="canonical" href="http://HOST/en/about">
  </head><body>en about</body></html>`,

  '/ko/about': `<!DOCTYPE html><html><head>
    <link rel="alternate" hreflang="en" href="http://HOST/en/about">
    <link rel="alternate" hreflang="ko" href="http://HOST/ko/about">
    <link rel="alternate" hreflang="x-default" href="http://HOST/en/about">
    <link rel="canonical" href="http://HOST/ko/about">
  </head><body>ko about</body></html>`,

  '/en/missing-reciprocal': `<!DOCTYPE html><html><head>
    <link rel="alternate" hreflang="en" href="http://HOST/en/missing-reciprocal">
    <link rel="alternate" hreflang="ko" href="http://HOST/ko/missing-reciprocal">
    <link rel="alternate" hreflang="x-default" href="http://HOST/en/missing-reciprocal">
    <link rel="canonical" href="http://HOST/en/missing-reciprocal">
  </head><body>en missing-reciprocal</body></html>`,

  '/ko/missing-reciprocal': `<!DOCTYPE html><html><head>
    <link rel="alternate" hreflang="ko" href="http://HOST/ko/missing-reciprocal">
    <link rel="alternate" hreflang="x-default" href="http://HOST/ko/missing-reciprocal">
    <link rel="canonical" href="http://HOST/ko/missing-reciprocal">
  </head><body>ko missing-reciprocal — intentionally broken: no link back to en page</body></html>`,

  '/en/canonical-conflict': `<!DOCTYPE html><html><head>
    <link rel="alternate" hreflang="en" href="http://HOST/en/canonical-conflict">
    <link rel="alternate" hreflang="ko" href="http://HOST/ko/canonical-conflict">
    <link rel="canonical" href="http://HOST/ko/canonical-conflict">
  </head><body>en canonical-conflict — intentionally broken: canonical points to ko</body></html>`,

  '/ko/canonical-conflict': `<!DOCTYPE html><html><head>
    <link rel="alternate" hreflang="en" href="http://HOST/en/canonical-conflict">
    <link rel="alternate" hreflang="ko" href="http://HOST/ko/canonical-conflict">
    <link rel="canonical" href="http://HOST/ko/canonical-conflict">
  </head><body>ko canonical-conflict</body></html>`,
};

let server: Server;
let baseUrl: string;

beforeAll(
  () =>
    new Promise<void>((resolve) => {
      server = createServer((req, res) => {
        const path = req.url ?? '/';
        const body = pages[path];
        if (body) {
          const html = body.replace(/HOST/g, new URL(baseUrl).host);
          res.writeHead(200, { 'Content-Type': 'text/html' });
          res.end(html);
        } else {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
        }
      });
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    }),
);

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

describe('check() end-to-end against local HTTP server', () => {
  it('passes with fully symmetric hreflang and correct canonicals', async () => {
    const result = await check([`${baseUrl}/en/about`, `${baseUrl}/ko/about`]);
    expect(result.pass).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.pages).toHaveLength(2);
    expect(result.pages.every((p) => p.statusCode === 200)).toBe(true);
  });

  it('detects missing-reciprocal when ko page omits its self-reference', async () => {
    const result = await check([
      `${baseUrl}/en/missing-reciprocal`,
      `${baseUrl}/ko/missing-reciprocal`,
    ]);
    const types = result.issues.map((i) => i.type);
    expect(types).toContain('missing-reciprocal');
    expect(result.pass).toBe(false);
  });

  it('detects canonical-conflicts-hreflang when en page canonical points to ko', async () => {
    const result = await check([
      `${baseUrl}/en/canonical-conflict`,
      `${baseUrl}/ko/canonical-conflict`,
    ]);
    const types = result.issues.map((i) => i.type);
    expect(types).toContain('canonical-conflicts-hreflang');
    expect(result.pass).toBe(false);
  });

  it('returns status-non-200 for a 404 page', async () => {
    const result = await check([`${baseUrl}/en/about`, `${baseUrl}/ja/does-not-exist`]);
    const types = result.issues.map((i) => i.type);
    expect(types).toContain('status-non-200');
    expect(result.pass).toBe(false);
  });

  it('fetches pages discovered via hreflang links (crawl expansion)', async () => {
    const result = await check([`${baseUrl}/en/about`]);
    const urls = result.pages.map((p) => p.url);
    expect(urls).toContain(`${baseUrl}/ko/about`);
  });
});
