import type { PageData, Issue } from '../report.js';

function normalizeUrl(url: string): string {
  try {
    return new URL(url).toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

export function validateStatusCodes(pages: PageData[]): Issue[] {
  const issues: Issue[] = [];
  const urlToPage = new Map<string, PageData>();

  for (const page of pages) {
    urlToPage.set(normalizeUrl(page.url), page);
  }

  for (const page of pages) {
    if (page.statusCode !== 200 && page.statusCode !== 0) {
      issues.push({
        type: 'status-non-200',
        url: page.url,
        detail: `HTTP ${page.statusCode}`,
      });
    }
  }

  const assigned = new Set<string>();

  for (const page of pages) {
    const pageKey = normalizeUrl(page.url);
    if (assigned.has(pageKey) || page.hreflangLinks.length === 0) continue;

    const group: { hreflang: string; url: string; statusCode: number }[] = [];
    const groupKeys = new Set<string>([pageKey]);

    for (const link of page.hreflangLinks) {
      if (link.hreflang === 'x-default') continue;
      const normalizedHref = normalizeUrl(link.href);
      const targetPage = urlToPage.get(normalizedHref);
      if (targetPage) {
        group.push({ hreflang: link.hreflang, url: link.href, statusCode: targetPage.statusCode });
        groupKeys.add(normalizedHref);
      }
    }

    if (group.length >= 2) {
      const statusCodes = new Set(group.map((g) => g.statusCode));
      if (statusCodes.size > 1) {
        const detail = group.map((g) => `${g.hreflang}: HTTP ${g.statusCode}`).join(', ');
        issues.push({
          type: 'status-asymmetry',
          url: page.url,
          detail: `Locale status asymmetry — ${detail}`,
        });
      }
    }

    for (const key of groupKeys) assigned.add(key);
  }

  return issues;
}
