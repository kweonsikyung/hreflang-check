import type { PageData, Issue } from '../report.js';

function normalizeUrl(url: string): string {
  try {
    return new URL(url).toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

export function validateHreflang(pages: PageData[]): Issue[] {
  const issues: Issue[] = [];
  const urlToPage = new Map<string, PageData>();

  for (const page of pages) {
    urlToPage.set(normalizeUrl(page.url), page);
  }

  for (const page of pages) {
    if (page.statusCode !== 200 || page.hreflangLinks.length === 0) continue;

    const hreflangLocales = new Set(page.hreflangLinks.map((l) => l.hreflang));

    if (!hreflangLocales.has('x-default')) {
      issues.push({
        type: 'missing-x-default',
        url: page.url,
        detail: 'Page has hreflang links but no x-default alternate',
      });
    }

    for (const link of page.hreflangLinks) {
      if (link.hreflang === 'x-default') continue;

      const targetPage = urlToPage.get(normalizeUrl(link.href));
      if (!targetPage) continue;

      const hasReciprocal = targetPage.hreflangLinks.some(
        (tl) => normalizeUrl(tl.href) === normalizeUrl(page.url),
      );

      if (!hasReciprocal) {
        issues.push({
          type: 'missing-reciprocal',
          url: page.url,
          detail: `${link.href} (hreflang="${link.hreflang}") does not link back to ${page.url}`,
        });
      }
    }
  }

  return issues;
}
