import { describe, it, expect } from 'vitest';
import { validateHreflang } from './hreflang.js';
import type { PageData } from '../report.js';

const base = (overrides: Partial<PageData>): PageData => ({
  url: 'https://example.com/en/about',
  statusCode: 200,
  hreflangLinks: [],
  canonical: 'https://example.com/en/about',
  ...overrides,
});

describe('validateHreflang', () => {
  it('returns no issues when pages are correctly linked', () => {
    const enPage = base({
      url: 'https://example.com/en/about',
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
    });
    const koPage = base({
      url: 'https://example.com/ko/about',
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
    });

    const issues = validateHreflang([enPage, koPage]);
    expect(issues).toHaveLength(0);
  });

  it('flags missing x-default', () => {
    const enPage = base({
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
      ],
    });
    const koPage = base({
      url: 'https://example.com/ko/about',
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
      ],
    });

    const issues = validateHreflang([enPage, koPage]);
    const xDefaultIssues = issues.filter((i) => i.type === 'missing-x-default');
    expect(xDefaultIssues.length).toBeGreaterThan(0);
  });

  it('flags missing reciprocal link', () => {
    const enPage = base({
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
    });
    const koPage = base({
      url: 'https://example.com/ko/about',
      // ko page does NOT link back to en/about
      hreflangLinks: [
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/ko/about' },
      ],
    });

    const issues = validateHreflang([enPage, koPage]);
    const reciprocalIssues = issues.filter((i) => i.type === 'missing-reciprocal');
    expect(reciprocalIssues.length).toBeGreaterThan(0);
    expect(reciprocalIssues[0].url).toBe('https://example.com/en/about');
  });

  it('skips pages with non-200 status', () => {
    const page = base({ statusCode: 404, hreflangLinks: [] });
    const issues = validateHreflang([page]);
    expect(issues).toHaveLength(0);
  });

  it('skips pages with no hreflang links', () => {
    const page = base({ hreflangLinks: [] });
    const issues = validateHreflang([page]);
    expect(issues).toHaveLength(0);
  });

  it('does not flag missing reciprocal for uncrawled pages', () => {
    const enPage = base({
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
    });

    // ko page not in pages array (wasn't crawled)
    const issues = validateHreflang([enPage]);
    const reciprocalIssues = issues.filter((i) => i.type === 'missing-reciprocal');
    expect(reciprocalIssues).toHaveLength(0);
  });
});
