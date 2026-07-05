export { crawl, parseSitemap, fetchPage } from './crawler.js';
export type { CrawlOptions } from './crawler.js';
export { validateHreflang } from './validators/hreflang.js';
export { validateCanonical } from './validators/canonical.js';
export { validateStatusCodes } from './validators/status-code.js';
export type { PageData, HreflangLink, Issue, IssueType, CheckResult } from './report.js';

import { crawl } from './crawler.js';
import { validateHreflang } from './validators/hreflang.js';
import { validateCanonical } from './validators/canonical.js';
import { validateStatusCodes } from './validators/status-code.js';
import type { CrawlOptions } from './crawler.js';
import type { CheckResult } from './report.js';

export async function check(urls: string[], options: CrawlOptions = {}): Promise<CheckResult> {
  const pages = await crawl(urls, options);
  const issues = [
    ...validateStatusCodes(pages),
    ...validateHreflang(pages),
    ...validateCanonical(pages),
  ];
  return { pages, issues, pass: issues.length === 0 };
}
