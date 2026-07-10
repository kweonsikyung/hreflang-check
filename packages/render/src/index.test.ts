import { describe, it, expect } from 'vitest';
import { comparePageData } from './index.js';
import type { PageData } from '@hreflang-check/core';

const page = (overrides: Partial<PageData>): PageData => ({
  url: 'https://example.com/en',
  statusCode: 200,
  hreflangLinks: [],
  canonical: null,
  ...overrides,
});

describe('comparePageData', () => {
  it('no diff when raw and rendered are identical', () => {
    const p = page({
      hreflangLinks: [{ hreflang: 'en', href: 'https://example.com/en' }],
      canonical: 'https://example.com/en',
    });
    const diff = comparePageData(p, p);
    expect(diff.hasDiff).toBe(false);
    expect(diff.hreflangOnlyInJs).toHaveLength(0);
    expect(diff.hreflangOnlyInRaw).toHaveLength(0);
    expect(diff.canonicalChanged).toBe(false);
  });

  it('detects hreflang links only present after JS render (client-side injection)', () => {
    const raw = page({});
    const rendered = page({
      hreflangLinks: [
        { hreflang: 'ko', href: 'https://example.com/ko' },
        { hreflang: 'ja', href: 'https://example.com/ja' },
      ],
    });
    const diff = comparePageData(raw, rendered);
    expect(diff.hasDiff).toBe(true);
    expect(diff.hreflangOnlyInJs).toHaveLength(2);
    expect(diff.hreflangOnlyInJs.map((l) => l.hreflang)).toEqual(['ko', 'ja']);
    expect(diff.hreflangOnlyInRaw).toHaveLength(0);
  });

  it('detects hreflang links removed after render', () => {
    const raw = page({
      hreflangLinks: [{ hreflang: 'en', href: 'https://example.com/en' }],
    });
    const rendered = page({});
    const diff = comparePageData(raw, rendered);
    expect(diff.hasDiff).toBe(true);
    expect(diff.hreflangOnlyInRaw).toHaveLength(1);
    expect(diff.hreflangOnlyInJs).toHaveLength(0);
  });

  it('detects canonical appearing only after JS render', () => {
    const raw = page({ canonical: null });
    const rendered = page({ canonical: 'https://example.com/en' });
    const diff = comparePageData(raw, rendered);
    expect(diff.hasDiff).toBe(true);
    expect(diff.canonicalChanged).toBe(true);
    expect(diff.rawCanonical).toBeNull();
    expect(diff.renderedCanonical).toBe('https://example.com/en');
  });

  it('detects canonical changing between raw and rendered', () => {
    const raw = page({ canonical: 'https://example.com/old' });
    const rendered = page({ canonical: 'https://example.com/new' });
    const diff = comparePageData(raw, rendered);
    expect(diff.hasDiff).toBe(true);
    expect(diff.canonicalChanged).toBe(true);
  });

  it('no diff when both have same canonical and empty hreflang', () => {
    const p = page({ canonical: 'https://example.com/en' });
    const diff = comparePageData(p, p);
    expect(diff.hasDiff).toBe(false);
    expect(diff.canonicalChanged).toBe(false);
  });
});
