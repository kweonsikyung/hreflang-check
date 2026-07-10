import type { PageData, HreflangLink } from '@hreflang-check/core';

export interface RenderOptions {
  userAgent?: string;
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle';
  timeoutMs?: number;
}

export interface RenderDiff {
  url: string;
  /** hreflang links that only appear after JS execution — invisible to bots crawling raw HTML */
  hreflangOnlyInJs: HreflangLink[];
  /** hreflang links present in raw HTML but gone after render (unusual, worth flagging) */
  hreflangOnlyInRaw: HreflangLink[];
  canonicalChanged: boolean;
  rawCanonical: string | null;
  renderedCanonical: string | null;
  hasDiff: boolean;
}

export async function fetchPageRendered(url: string, options: RenderOptions = {}): Promise<PageData> {
  // Dynamic import so the package compiles and loads even without playwright installed.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let pw: any;
  try {
    pw = await import('playwright');
  } catch {
    throw new Error(
      'playwright is not installed. Run: npm install playwright && npx playwright install chromium',
    );
  }

  const { userAgent, waitUntil = 'networkidle', timeoutMs = 30000 } = options;
  const browser = await pw.chromium.launch({ headless: true });

  try {
    const context = await browser.newContext(userAgent ? { userAgent } : {});
    const page = await context.newPage();
    const response = await page.goto(url, { waitUntil, timeout: timeoutMs });
    const statusCode: number = response?.status() ?? 0;

    const hreflangLinks: HreflangLink[] = await page.evaluate(() => {
      const links: { hreflang: string; href: string }[] = [];
      document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el: Element) => {
        const hreflang = el.getAttribute('hreflang');
        const href = el.getAttribute('href');
        if (hreflang && href) links.push({ hreflang: hreflang.toLowerCase(), href });
      });
      return links;
    });

    const canonical: string | null = await page.evaluate(
      () => document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
    );

    return { url, statusCode, hreflangLinks, canonical };
  } finally {
    await browser.close();
  }
}

export function comparePageData(raw: PageData, rendered: PageData): RenderDiff {
  const rawMap = new Map(raw.hreflangLinks.map((l) => [l.hreflang, l.href]));
  const renderedMap = new Map(rendered.hreflangLinks.map((l) => [l.hreflang, l.href]));

  const hreflangOnlyInJs: HreflangLink[] = [];
  for (const [hreflang, href] of renderedMap) {
    if (!rawMap.has(hreflang)) hreflangOnlyInJs.push({ hreflang, href });
  }

  const hreflangOnlyInRaw: HreflangLink[] = [];
  for (const [hreflang, href] of rawMap) {
    if (!renderedMap.has(hreflang)) hreflangOnlyInRaw.push({ hreflang, href });
  }

  const canonicalChanged = raw.canonical !== rendered.canonical;

  return {
    url: raw.url,
    hreflangOnlyInJs,
    hreflangOnlyInRaw,
    canonicalChanged,
    rawCanonical: raw.canonical,
    renderedCanonical: rendered.canonical,
    hasDiff: hreflangOnlyInJs.length > 0 || hreflangOnlyInRaw.length > 0 || canonicalChanged,
  };
}
