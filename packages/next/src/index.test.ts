import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { readNextI18nConfig, buildLocaleUrls, findNextConfig } from './index.js';

const TMP = join(tmpdir(), 'hreflang-next-test-' + Date.now());

beforeAll(() => mkdir(TMP, { recursive: true }));
afterAll(() => rm(TMP, { recursive: true, force: true }));

describe('readNextI18nConfig', () => {
  it('extracts locales and defaultLocale from a CJS-style config via regex fallback', async () => {
    const configPath = join(TMP, 'next.config.js');
    await writeFile(
      configPath,
      `module.exports = {
  i18n: {
    locales: ['en', 'ko', 'ja'],
    defaultLocale: 'en',
  },
};`,
    );
    const result = await readNextI18nConfig(configPath);
    expect(result.locales).toEqual(['en', 'ko', 'ja']);
    expect(result.defaultLocale).toBe('en');
  });

  it('extracts locales with double-quoted strings', async () => {
    const configPath = join(TMP, 'next.config.dq.js');
    await writeFile(
      configPath,
      `module.exports = { i18n: { locales: ["en", "ko"], defaultLocale: "en" } };`,
    );
    const result = await readNextI18nConfig(configPath);
    expect(result.locales).toEqual(['en', 'ko']);
  });

  it('throws when no locales array is found', async () => {
    const configPath = join(TMP, 'next.config.empty.js');
    await writeFile(configPath, `module.exports = { reactStrictMode: true };`);
    await expect(readNextI18nConfig(configPath)).rejects.toThrow('i18n.locales');
  });
});

describe('buildLocaleUrls', () => {
  it('generates locale-prefixed URLs for each path', () => {
    const urls = buildLocaleUrls('https://example.com', ['/about', '/pricing'], ['en', 'ko']);
    expect(urls).toEqual([
      'https://example.com/en/about',
      'https://example.com/en/pricing',
      'https://example.com/ko/about',
      'https://example.com/ko/pricing',
    ]);
  });

  it('handles base URL with trailing slash', () => {
    const urls = buildLocaleUrls('https://example.com/', ['/about'], ['en']);
    expect(urls).toEqual(['https://example.com/en/about']);
  });

  it('handles paths without leading slash', () => {
    const urls = buildLocaleUrls('https://example.com', ['about'], ['en']);
    expect(urls).toEqual(['https://example.com/en/about']);
  });
});

describe('findNextConfig', () => {
  it('finds next.config.js in a project directory', async () => {
    const projectDir = join(TMP, 'proj');
    await mkdir(projectDir, { recursive: true });
    await writeFile(join(projectDir, 'next.config.js'), 'module.exports = {}');
    const found = await findNextConfig(projectDir);
    expect(found).toContain('next.config.js');
  });

  it('prefers next.config.mjs over next.config.js', async () => {
    const projectDir = join(TMP, 'proj-mjs');
    await mkdir(projectDir, { recursive: true });
    await writeFile(join(projectDir, 'next.config.js'), 'module.exports = {}');
    await writeFile(join(projectDir, 'next.config.mjs'), 'export default {}');
    const found = await findNextConfig(projectDir);
    expect(found).toContain('next.config.mjs');
  });

  it('throws when no config file exists', async () => {
    const projectDir = join(TMP, 'proj-empty');
    await mkdir(projectDir, { recursive: true });
    await expect(findNextConfig(projectDir)).rejects.toThrow('No next.config');
  });
});
