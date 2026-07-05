import { describe, it, expect } from 'vitest';
import { validateCanonical } from './canonical.js';
import type { PageData } from '../report.js';

const base = (overrides: Partial<PageData>): PageData => ({
  url: 'https://example.com/en/about',
  statusCode: 200,
  hreflangLinks: [],
  canonical: 'https://example.com/en/about',
  ...overrides,
});

describe('validateCanonical', () => {
  it('returns no issues for a correct canonical', () => {
    const page = base({
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
      canonical: 'https://example.com/en/about',
    });

    const issues = validateCanonical([page]);
    expect(issues).toHaveLength(0);
  });

  it('flags missing canonical tag', () => {
    const page = base({ canonical: null });
    const issues = validateCanonical([page]);
    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('canonical-missing');
  });

  it('flags canonical conflicting with hreflang self-reference', () => {
    const page = base({
      url: 'https://example.com/ko/about',
      // page declares itself as the ko version
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
      ],
      // but canonical points to en version — conflict!
      canonical: 'https://example.com/en/about',
    });

    const issues = validateCanonical([page]);
    expect(issues).toHaveLength(1);
    expect(issues[0].type).toBe('canonical-conflicts-hreflang');
  });

  it('allows canonical pointing elsewhere when page does not self-reference', () => {
    const page = base({
      url: 'https://example.com/ko/about',
      // page does NOT declare itself in hreflang
      hreflangLinks: [{ hreflang: 'en', href: 'https://example.com/en/about' }],
      canonical: 'https://example.com/en/about',
    });

    const issues = validateCanonical([page]);
    expect(issues).toHaveLength(0);
  });

  it('skips non-200 pages', () => {
    const page = base({ statusCode: 404, canonical: null });
    const issues = validateCanonical([page]);
    expect(issues).toHaveLength(0);
  });
});
