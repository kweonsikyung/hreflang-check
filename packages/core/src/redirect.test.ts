import { describe, it, expect } from 'vitest';
import { analyzeChain, validateRedirectChains } from './redirect.js';

describe('analyzeChain', () => {
  it('0 hops — direct page, no redirect', () => {
    const r = analyzeChain(['https://example.com/'], null);
    expect(r.hopCount).toBe(0);
    expect(r.hasLoop).toBe(false);
    expect(r.finalUrl).toBe('https://example.com/');
    expect(r.canonicalMismatch).toBe(false);
  });

  it('1 hop — single redirect', () => {
    const r = analyzeChain(['https://example.com/old', 'https://example.com/new'], null);
    expect(r.hopCount).toBe(1);
    expect(r.hasLoop).toBe(false);
    expect(r.finalUrl).toBe('https://example.com/new');
  });

  it('detects loop when same URL reappears in chain', () => {
    const r = analyzeChain(
      ['https://a.com/', 'https://b.com/', 'https://a.com/'],
      null,
    );
    expect(r.hasLoop).toBe(true);
  });

  it('detects canonical mismatch when final URL differs', () => {
    const r = analyzeChain(
      ['https://a.com/old', 'https://a.com/new'],
      'https://a.com/other',
    );
    expect(r.canonicalMismatch).toBe(true);
  });

  it('no canonical mismatch when final URL matches canonical', () => {
    const r = analyzeChain(
      ['https://a.com/old', 'https://a.com/new'],
      'https://a.com/new',
    );
    expect(r.canonicalMismatch).toBe(false);
  });

  it('no canonical mismatch when loop is present (loop takes precedence)', () => {
    const r = analyzeChain(
      ['https://a.com/', 'https://b.com/', 'https://a.com/'],
      'https://b.com/',
    );
    expect(r.canonicalMismatch).toBe(false);
  });
});

describe('validateRedirectChains', () => {
  it('no issues for 0-hop chain', () => {
    const chain = analyzeChain(['https://example.com/'], 'https://example.com/');
    expect(validateRedirectChains([chain])).toHaveLength(0);
  });

  it('no issues for clean 1-hop with matching canonical', () => {
    const chain = analyzeChain(
      ['https://a.com/old', 'https://a.com/new'],
      'https://a.com/new',
    );
    expect(validateRedirectChains([chain])).toHaveLength(0);
  });

  it('flags redirect-loop and does not also flag too-many-hops', () => {
    const chain = analyzeChain(
      ['https://a.com/', 'https://b.com/', 'https://a.com/'],
      null,
    );
    const issues = validateRedirectChains([chain]);
    expect(issues.some((i) => i.type === 'redirect-loop')).toBe(true);
    expect(issues.some((i) => i.type === 'redirect-too-many-hops')).toBe(false);
  });

  it('flags redirect-too-many-hops for 2-hop chain', () => {
    const chain = analyzeChain(
      ['https://a.com/', 'https://b.com/', 'https://c.com/'],
      null,
    );
    const issues = validateRedirectChains([chain]);
    expect(issues.some((i) => i.type === 'redirect-too-many-hops')).toBe(true);
  });

  it('flags redirect-canonical-mismatch', () => {
    const chain = analyzeChain(
      ['https://a.com/old', 'https://a.com/new'],
      'https://a.com/completely-different',
    );
    const issues = validateRedirectChains([chain]);
    expect(issues.some((i) => i.type === 'redirect-canonical-mismatch')).toBe(true);
  });

  it('flags both too-many-hops and canonical-mismatch when both apply', () => {
    const chain = analyzeChain(
      ['https://a.com/', 'https://b.com/', 'https://c.com/'],
      'https://a.com/',
    );
    const issues = validateRedirectChains([chain]);
    expect(issues.some((i) => i.type === 'redirect-too-many-hops')).toBe(true);
    expect(issues.some((i) => i.type === 'redirect-canonical-mismatch')).toBe(true);
  });
});
