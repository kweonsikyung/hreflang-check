import { describe, it, expect } from 'vitest';
import { validateStatusCodes } from './status-code.js';
import type { PageData } from '../report.js';

const base = (overrides: Partial<PageData>): PageData => ({
  url: 'https://example.com/en/about',
  statusCode: 200,
  hreflangLinks: [],
  canonical: 'https://example.com/en/about',
  ...overrides,
});

describe('validateStatusCodes', () => {
  it('returns no issues when all pages are 200', () => {
    const enPage = base({
      url: 'https://example.com/en/about',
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

    const issues = validateStatusCodes([enPage, koPage]);
    expect(issues).toHaveLength(0);
  });

  it('flags non-200 pages', () => {
    const page = base({ url: 'https://example.com/ja/about', statusCode: 404 });
    const issues = validateStatusCodes([page]);
    const nonOkIssues = issues.filter((i) => i.type === 'status-non-200');
    expect(nonOkIssues).toHaveLength(1);
    expect(nonOkIssues[0].url).toBe('https://example.com/ja/about');
    expect(nonOkIssues[0].detail).toContain('404');
  });

  it('flags status asymmetry across locales', () => {
    const enPage = base({
      url: 'https://example.com/en/about',
      statusCode: 200,
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'ja', href: 'https://example.com/ja/about' },
      ],
    });
    const koPage = base({ url: 'https://example.com/ko/about', statusCode: 200 });
    const jaPage = base({ url: 'https://example.com/ja/about', statusCode: 404 });

    const issues = validateStatusCodes([enPage, koPage, jaPage]);
    const asymmetryIssues = issues.filter((i) => i.type === 'status-asymmetry');
    expect(asymmetryIssues).toHaveLength(1);
    expect(asymmetryIssues[0].url).toBe('https://example.com/en/about');
  });

  it('does not flag asymmetry when fewer than 2 locale pages are found', () => {
    const enPage = base({
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
      ],
    });
    // ko page not in the array — only 1 known locale page
    const issues = validateStatusCodes([enPage]);
    const asymmetryIssues = issues.filter((i) => i.type === 'status-asymmetry');
    expect(asymmetryIssues).toHaveLength(0);
  });
});
