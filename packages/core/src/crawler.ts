import * as cheerio from 'cheerio';
import type { PageData, HreflangLink } from './report.js';

export interface CrawlOptions {
  userAgent?: string;
  concurrency?: number;
}

export const DEFAULT_USER_AGENT = 'hreflang-check/0.1.0';

function normalizeUrl(url: string): string {
  try {
    return new URL(url).toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

function toAbsolute(href: string, base: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

export async function parseSitemap(url: string, userAgent: string): Promise<string[]> {
  const res = await fetch(url, { headers: { 'User-Agent': userAgent } });
  if (!res.ok) throw new Error(`Failed to fetch sitemap ${url}: HTTP ${res.status}`);

  const xml = await res.text();
  const $ = cheerio.load(xml, { xmlMode: true });

  if ($('sitemapindex').length > 0) {
    const sitemapUrls = $('sitemap loc')
      .map((_, el) => $(el).text().trim())
      .toArray();
    const subResults = await Promise.all(sitemapUrls.map((u) => parseSitemap(u, userAgent)));
    return subResults.flat();
  }

  return $('url loc')
    .map((_, el) => $(el).text().trim())
    .toArray();
}

export async function fetchPage(url: string, userAgent: string): Promise<PageData> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': userAgent },
      redirect: 'follow',
    });

    const statusCode = res.status;
    const contentType = res.headers.get('content-type') ?? '';

    if (!contentType.includes('text/html')) {
      return { url, statusCode, hreflangLinks: [], canonical: null };
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    const hreflangLinks: HreflangLink[] = [];
    $('link[rel="alternate"][hreflang]').each((_, el) => {
      const hreflang = $(el).attr('hreflang');
      const rawHref = $(el).attr('href');
      if (hreflang && rawHref) {
        const href = toAbsolute(rawHref, url);
        hreflangLinks.push({ hreflang: hreflang.toLowerCase(), href });
      }
    });

    const rawCanonical = $('link[rel="canonical"]').attr('href') ?? null;
    const canonical = rawCanonical ? toAbsolute(rawCanonical, url) : null;
    return { url, statusCode, hreflangLinks, canonical };
  } catch (err) {
    return { url, statusCode: 0, hreflangLinks: [], canonical: null, error: String(err) };
  }
}

async function fetchBatch(urls: string[], userAgent: string, concurrency: number): Promise<PageData[]> {
  const results: PageData[] = [];
  for (let i = 0; i < urls.length; i += concurrency) {
    const batch = urls.slice(i, i + concurrency);
    const batchResults = await Promise.all(batch.map((url) => fetchPage(url, userAgent)));
    results.push(...batchResults);
  }
  return results;
}

export async function crawl(startUrls: string[], options: CrawlOptions = {}): Promise<PageData[]> {
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  const concurrency = options.concurrency ?? 5;

  const fetchedPages = await fetchBatch(startUrls, userAgent, concurrency);

  const crawledKeys = new Set(startUrls.map(normalizeUrl));
  const additionalUrls: string[] = [];

  for (const page of fetchedPages) {
    for (const link of page.hreflangLinks) {
      const key = normalizeUrl(link.href);
      if (!crawledKeys.has(key)) {
        crawledKeys.add(key);
        additionalUrls.push(link.href);
      }
    }
  }

  if (additionalUrls.length === 0) return fetchedPages;

  const additionalPages = await fetchBatch(additionalUrls, userAgent, concurrency);
  return [...fetchedPages, ...additionalPages];
}
