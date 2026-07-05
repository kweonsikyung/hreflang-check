import type { PageData, Issue } from '../report.js';

function normalizeUrl(url: string): string {
  try {
    return new URL(url).toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

export function validateCanonical(pages: PageData[]): Issue[] {
  const issues: Issue[] = [];

  for (const page of pages) {
    if (page.statusCode !== 200) continue;

    if (!page.canonical) {
      issues.push({
        type: 'canonical-missing',
        url: page.url,
        detail: 'No canonical tag found',
      });
      continue;
    }

    // If the page declares itself in hreflang (self-reference), the canonical
    // should point to the page itself. A mismatch means the page is saying
    // "I am the ko version" in hreflang but "treat en version as canonical" —
    // which confuses Googlebot about which locale this URL represents.
    const selfHreflang = page.hreflangLinks.find(
      (link) => normalizeUrl(link.href) === normalizeUrl(page.url),
    );

    if (selfHreflang && normalizeUrl(page.canonical) !== normalizeUrl(page.url)) {
      issues.push({
        type: 'canonical-conflicts-hreflang',
        url: page.url,
        detail: `Canonical (${page.canonical}) differs from page URL but page self-references in hreflang (hreflang="${selfHreflang.hreflang}")`,
      });
    }
  }

  return issues;
}
