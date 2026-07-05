import { describe, it, expect } from 'vitest';
import { generateHtmlReport } from './index.js';
import type { CheckResult } from '@hreflang-check/core';

const cleanResult: CheckResult = {
  pages: [
    {
      url: 'https://example.com/en/about',
      statusCode: 200,
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
      canonical: 'https://example.com/en/about',
    },
    {
      url: 'https://example.com/ko/about',
      statusCode: 200,
      hreflangLinks: [
        { hreflang: 'en', href: 'https://example.com/en/about' },
        { hreflang: 'ko', href: 'https://example.com/ko/about' },
        { hreflang: 'x-default', href: 'https://example.com/en/about' },
      ],
      canonical: 'https://example.com/ko/about',
    },
  ],
  issues: [],
  redirectChains: [
    { startUrl: 'https://example.com/en/about', chain: ['https://example.com/en/about'], hopCount: 0, hasLoop: false, finalUrl: 'https://example.com/en/about', canonicalMismatch: false },
    { startUrl: 'https://example.com/ko/about', chain: ['https://example.com/ko/about'], hopCount: 0, hasLoop: false, finalUrl: 'https://example.com/ko/about', canonicalMismatch: false },
  ],
  pass: true,
};

const failResult: CheckResult = {
  pages: [
    {
      url: 'https://example.com/en/about',
      statusCode: 200,
      hreflangLinks: [],
      canonical: null,
    },
    {
      url: 'https://example.com/ko/about',
      statusCode: 404,
      hreflangLinks: [],
      canonical: null,
    },
  ],
  issues: [
    { type: 'status-non-200', url: 'https://example.com/ko/about', detail: 'HTTP 404' },
    { type: 'canonical-missing', url: 'https://example.com/en/about', detail: 'No canonical tag found' },
  ],
  redirectChains: [
    { startUrl: 'https://example.com/old', chain: ['https://example.com/old', 'https://example.com/mid', 'https://example.com/new'], hopCount: 2, hasLoop: false, finalUrl: 'https://example.com/new', canonicalMismatch: true },
  ],
  pass: false,
};

describe('generateHtmlReport', () => {
  it('produces valid HTML with DOCTYPE and closing tag', () => {
    const html = generateHtmlReport(cleanResult);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('</html>');
  });

  it('shows PASS status for clean result', () => {
    const html = generateHtmlReport(cleanResult);
    expect(html).toContain('PASS');
    expect(html).toContain('All clear');
  });

  it('shows FAIL status when issues exist', () => {
    const html = generateHtmlReport(failResult);
    expect(html).toContain('FAIL');
  });

  it('includes issue types in failing report', () => {
    const html = generateHtmlReport(failResult);
    expect(html).toContain('status-non-200');
    expect(html).toContain('canonical-missing');
  });

  it('includes issue detail text', () => {
    const html = generateHtmlReport(failResult);
    expect(html).toContain('HTTP 404');
    expect(html).toContain('No canonical tag found');
  });

  it('includes page URLs', () => {
    const html = generateHtmlReport(cleanResult);
    expect(html).toContain('https://example.com/en/about');
    expect(html).toContain('https://example.com/ko/about');
  });

  it('shows redirect chain with too-many-hops badge', () => {
    const html = generateHtmlReport(failResult);
    expect(html).toContain('2 hops');
    expect(html).toContain('canonical mismatch');
  });

  it('shows no-redirects message for clean result', () => {
    const html = generateHtmlReport(cleanResult);
    expect(html).toContain('No redirects detected');
  });
});
