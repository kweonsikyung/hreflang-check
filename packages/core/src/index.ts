export { crawl, parseSitemap, fetchPage, DEFAULT_USER_AGENT } from './crawler.js';
export type { CrawlOptions } from './crawler.js';
export { validateHreflang } from './validators/hreflang.js';
export { validateCanonical } from './validators/canonical.js';
export { validateStatusCodes } from './validators/status-code.js';
export { fetchRedirectChain, analyzeChain, validateRedirectChains } from './redirect.js';
export type {
  PageData,
  HreflangLink,
  Issue,
  IssueType,
  CheckResult,
  RedirectChain,
} from './report.js';

import { crawl, DEFAULT_USER_AGENT } from './crawler.js';
import { validateHreflang } from './validators/hreflang.js';
import { validateCanonical } from './validators/canonical.js';
import { validateStatusCodes } from './validators/status-code.js';
import { fetchRedirectChain, analyzeChain, validateRedirectChains } from './redirect.js';
import type { CrawlOptions } from './crawler.js';
import type { CheckResult, PageData } from './report.js';

async function fetchChainsConcurrent(
  pages: PageData[],
  userAgent: string,
  concurrency: number,
) {
  const results = [];
  for (let i = 0; i < pages.length; i += concurrency) {
    const batch = pages.slice(i, i + concurrency);
    const batchResults = await Promise.all(
      batch.map(async (page) => {
        const raw = await fetchRedirectChain(page.url, userAgent);
        return analyzeChain(raw, page.canonical);
      }),
    );
    results.push(...batchResults);
  }
  return results;
}

export async function check(urls: string[], options: CrawlOptions = {}): Promise<CheckResult> {
  const userAgent = options.userAgent ?? DEFAULT_USER_AGENT;
  const concurrency = options.concurrency ?? 5;

  const pages = await crawl(urls, options);
  const redirectChains = await fetchChainsConcurrent(pages, userAgent, concurrency);

  const issues = [
    ...validateStatusCodes(pages),
    ...validateHreflang(pages),
    ...validateCanonical(pages),
    ...validateRedirectChains(redirectChains),
  ];

  return { pages, issues, redirectChains, pass: issues.length === 0 };
}
