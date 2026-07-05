import type { Issue, RedirectChain } from './report.js';

const MAX_HOPS = 10;

function normalizeUrl(url: string): string {
  try {
    return new URL(url).toString().replace(/\/$/, '');
  } catch {
    return url;
  }
}

export async function fetchRedirectChain(
  url: string,
  userAgent: string,
  maxHops = MAX_HOPS,
): Promise<string[]> {
  const chain: string[] = [url];
  let current = url;

  for (let i = 0; i < maxHops; i++) {
    let res: Response;
    try {
      res = await fetch(current, {
        headers: { 'User-Agent': userAgent },
        redirect: 'manual',
      });
    } catch {
      break;
    }

    if (res.status < 300 || res.status >= 400) break;

    const location = res.headers.get('location');
    if (!location) break;

    const next = new URL(location, current).toString();
    chain.push(next);

    if (chain.slice(0, -1).includes(next)) break;
    current = next;
  }

  return chain;
}

export function analyzeChain(chain: string[], canonical: string | null): RedirectChain {
  const hopCount = chain.length - 1;
  const finalUrl = chain[chain.length - 1];
  const hasLoop = new Set(chain).size < chain.length;

  const canonicalMismatch =
    !hasLoop &&
    canonical !== null &&
    normalizeUrl(finalUrl) !== normalizeUrl(canonical);

  return { startUrl: chain[0], chain, hopCount, hasLoop, finalUrl, canonicalMismatch };
}

export function validateRedirectChains(chains: RedirectChain[]): Issue[] {
  const issues: Issue[] = [];

  for (const rc of chains) {
    if (rc.hasLoop) {
      issues.push({
        type: 'redirect-loop',
        url: rc.startUrl,
        detail: `Redirect loop: ${rc.chain.join(' → ')}`,
      });
    } else if (rc.hopCount >= 2) {
      issues.push({
        type: 'redirect-too-many-hops',
        url: rc.startUrl,
        detail: `${rc.hopCount} hops (${rc.chain.join(' → ')})`,
      });
    }

    if (rc.canonicalMismatch) {
      issues.push({
        type: 'redirect-canonical-mismatch',
        url: rc.startUrl,
        detail: `Final redirect URL (${rc.finalUrl}) differs from canonical`,
      });
    }
  }

  return issues;
}
