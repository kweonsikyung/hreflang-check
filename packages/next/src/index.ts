import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export interface NextI18nConfig {
  locales: string[];
  defaultLocale: string | null;
}

/**
 * Reads next.config.js/mjs and extracts the i18n.locales and i18n.defaultLocale fields.
 * Tries dynamic import first; falls back to regex parsing if the config can't be loaded
 * (e.g. because `next` itself isn't installed in the environment running the check).
 */
export async function readNextI18nConfig(configPath: string): Promise<NextI18nConfig> {
  const absPath = resolve(configPath);

  try {
    const mod = await import(pathToFileURL(absPath).href);
    const config = mod.default ?? mod;
    const i18n = config?.i18n;
    if (i18n && Array.isArray(i18n.locales)) {
      return {
        locales: i18n.locales.map(String),
        defaultLocale: typeof i18n.defaultLocale === 'string' ? i18n.defaultLocale : null,
      };
    }
  } catch {
    // Dynamic import failed (next not installed, CJS interop issue, etc.) — fall through to regex
  }

  return parseConfigWithRegex(absPath);
}

async function parseConfigWithRegex(absPath: string): Promise<NextI18nConfig> {
  const src = await readFile(absPath, 'utf8');

  const localesMatch = src.match(/locales\s*:\s*\[([^\]]+)\]/);
  const defaultLocaleMatch = src.match(/defaultLocale\s*:\s*['"]([^'"]+)['"]/);

  if (!localesMatch) {
    throw new Error(
      `Could not find i18n.locales in ${absPath}. ` +
        `Make sure the config exports an object with an i18n.locales array.`,
    );
  }

  const locales = localesMatch[1]
    .split(',')
    .map((s: string) => s.trim().replace(/['"]/g, ''))
    .filter(Boolean);

  const defaultLocale = defaultLocaleMatch ? defaultLocaleMatch[1] : null;

  return { locales, defaultLocale };
}

/**
 * Given a base URL, a list of path slugs (e.g. ['/about', '/pricing']), and locales,
 * generates all locale-prefixed URL combinations.
 *
 * Example: ('https://example.com', ['/about'], ['en', 'ko'])
 *   → ['https://example.com/en/about', 'https://example.com/ko/about']
 */
export function buildLocaleUrls(
  baseUrl: string,
  paths: string[],
  locales: string[],
): string[] {
  const base = baseUrl.replace(/\/$/, '');
  const urls: string[] = [];
  for (const locale of locales) {
    for (const path of paths) {
      const slug = path.startsWith('/') ? path : `/${path}`;
      urls.push(`${base}/${locale}${slug}`);
    }
  }
  return urls;
}

/**
 * Resolves the next.config.js path relative to a project directory.
 * Prefers next.config.mjs over next.config.js when both exist.
 */
export async function findNextConfig(projectDir: string): Promise<string> {
  const candidates = [
    resolve(projectDir, 'next.config.mjs'),
    resolve(projectDir, 'next.config.ts'),
    resolve(projectDir, 'next.config.js'),
  ];

  for (const candidate of candidates) {
    try {
      await readFile(candidate, 'utf8');
      return candidate;
    } catch {
      // not found, try next
    }
  }

  throw new Error(
    `No next.config.js/mjs/ts found in ${projectDir}. ` +
      `Pass --next-config <path> to specify the config file explicitly.`,
  );
}
