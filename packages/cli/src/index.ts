import { Command } from 'commander';
import { writeFileSync } from 'node:fs';
import { check, parseSitemap } from '@hreflang-check/core';
import type { CheckResult, Issue, PageData, RedirectChain } from '@hreflang-check/core';
import { generateHtmlReport } from '@hreflang-check/reporter-html';
import { fetchPageRendered, comparePageData } from '@hreflang-check/render';
import type { RenderDiff, RenderOptions } from '@hreflang-check/render';
import { readNextI18nConfig, findNextConfig } from '@hreflang-check/next';

const program = new Command();

program
  .name('hreflang-check')
  .description('Verify multilingual SEO integrity: hreflang tags, canonicals, and status codes')
  .version('0.1.0');

program
  .command('check')
  .description('Crawl URLs and run all SEO checks')
  .option('--sitemap <url>', 'Sitemap XML URL to crawl')
  .option('--url <url...>', 'Explicit page URL(s) to check (repeatable)')
  .option('--locales <locales>', 'Expected locale codes, comma-separated (e.g. en,ko,ja)')
  .option('--next-config <path>', 'Path to next.config.js/mjs — auto-detects locales from i18n.locales')
  .option('--format <format>', 'Output format: table or json', 'table')
  .option('--user-agent <ua>', 'Custom User-Agent string', 'hreflang-check/0.1.0')
  .option('--concurrency <n>', 'Max concurrent requests', '5')
  .option('--report <path>', 'Write a self-contained HTML report to this path (e.g. ./report.html)')
  .option(
    '--render',
    'Also fetch each page with Playwright and diff raw HTML vs fully-rendered DOM (requires playwright installed)',
  )
  .option(
    '--spoof-googlebot',
    // Some sites serve different content to known bot UAs — use this flag to detect that.
    'Send Googlebot User-Agent instead (explicit opt-in; can affect content served)',
  )
  .action(async (opts) => {
    const format = opts.format as 'table' | 'json';

    if (!opts.sitemap && (!opts.url || opts.url.length === 0)) {
      process.stderr.write('Error: provide --sitemap <url> or --url <url>\n');
      process.exit(1);
    }

    if (opts.nextConfig && !opts.locales) {
      try {
        const configPath = opts.nextConfig as string;
        const i18n = await readNextI18nConfig(configPath);
        opts.locales = i18n.locales.join(',');
        process.stderr.write(`Detected locales from Next.js config: ${opts.locales}\n`);
      } catch (err) {
        process.stderr.write(`Error reading Next.js config: ${err}\n`);
        process.exit(1);
      }
    }

    const userAgent = opts.spoofGooglebot
      ? 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
      : opts.userAgent;

    const concurrency = parseInt(opts.concurrency, 10);

    let urls: string[] = opts.url ?? [];

    if (opts.sitemap) {
      try {
        process.stderr.write(`Parsing sitemap: ${opts.sitemap}\n`);
        const sitemapUrls = await parseSitemap(opts.sitemap, userAgent);
        urls = [...urls, ...sitemapUrls];
      } catch (err) {
        process.stderr.write(`Error parsing sitemap: ${err}\n`);
        process.exit(1);
      }
    }

    if (urls.length === 0) {
      process.stderr.write('Error: no URLs found to check\n');
      process.exit(1);
    }

    process.stderr.write(`Fetching ${urls.length} URL(s)...\n`);

    let result: CheckResult;
    try {
      result = await check(urls, { userAgent, concurrency });
    } catch (err) {
      process.stderr.write(`Error during crawl: ${err}\n`);
      process.exit(1);
    }

    if (opts.locales) {
      const expectedLocales = (opts.locales as string).split(',').map((l: string) => l.trim());
      result = checkMissingLocales(result, expectedLocales);
    }

    let renderDiffs: RenderDiff[] | undefined;
    if (opts.render) {
      process.stderr.write(`Running Playwright render comparison for ${result.pages.length} page(s)...\n`);
      try {
        renderDiffs = await runRenderDiffs(result.pages, {
          userAgent,
          concurrency,
        });
      } catch (err) {
        process.stderr.write(`Render error: ${err}\n`);
        process.exit(1);
      }
    }

    if (format === 'json') {
      process.stdout.write(JSON.stringify(renderDiffs ? { ...result, renderDiffs } : result, null, 2) + '\n');
    } else {
      printTable(result);
      if (renderDiffs) printRenderDiffs(renderDiffs);
    }

    if (opts.report) {
      const html = generateHtmlReport(result, renderDiffs);
      writeFileSync(opts.report, html, 'utf8');
      process.stderr.write(`HTML report written to ${opts.report}\n`);
    }

    const hasRenderIssue = renderDiffs ? renderDiffs.some((d) => d.hasDiff) : false;
    process.exit(result.pass && !hasRenderIssue ? 0 : 1);
  });

function localeMatches(expected: string, found: string): boolean {
  return found === expected || found.startsWith(`${expected}-`);
}

function checkMissingLocales(result: CheckResult, expectedLocales: string[]): CheckResult {
  const extraIssues: Issue[] = [];

  for (const page of result.pages) {
    if (page.statusCode !== 200 || page.hreflangLinks.length === 0) continue;
    for (const locale of expectedLocales) {
      const hasMatch = page.hreflangLinks.some((l) => localeMatches(locale, l.hreflang));
      if (!hasMatch) {
        extraIssues.push({
          type: 'missing-locale',
          url: page.url,
          detail: `Expected locale "${locale}" (or "${locale}-*" variant) not found in hreflang links`,
        });
      }
    }
  }

  const allIssues = [...result.issues, ...extraIssues];
  return { ...result, issues: allIssues, pass: allIssues.length === 0 };
}

function printRedirectChains(chains: RedirectChain[]): void {
  const active = chains.filter((c) => c.hopCount > 0 || c.hasLoop);
  if (active.length === 0) return;

  process.stdout.write('\nRedirect Chains:\n');
  for (const rc of active) {
    const tag = rc.hasLoop ? ' [LOOP]' : rc.hopCount >= 2 ? ' [!]' : '';
    process.stdout.write(`  ${rc.chain.join(' → ')}${tag}\n`);
    if (rc.canonicalMismatch) {
      process.stdout.write(`    canonical mismatch → expected ${rc.finalUrl}\n`);
    }
  }
  process.stdout.write('\n');
}

function printTable(result: CheckResult): void {
  const { pages, issues, redirectChains } = result;

  process.stdout.write('\nPages fetched:\n');

  const statusWidth = 6;
  const urlWidth = Math.min(80, Math.max(30, ...pages.map((p) => p.url.length)));

  for (const page of pages) {
    const status = page.error
      ? 'ERR'
      : String(page.statusCode).padStart(statusWidth - 1);
    const url = page.url.padEnd(urlWidth);
    const flag = page.statusCode !== 200 ? ' !' : '';
    process.stdout.write(`  ${status}  ${url}${flag}\n`);
  }

  process.stdout.write(`\n${pages.length} page(s) fetched\n`);

  printStatusMatrix(pages);
  printRedirectChains(redirectChains);

  if (issues.length === 0) {
    process.stdout.write('All checks passed.\n');
    return;
  }

  process.stdout.write(`\nIssues found: ${issues.length}\n\n`);

  const byType = new Map<string, Issue[]>();
  for (const issue of issues) {
    const group = byType.get(issue.type) ?? [];
    group.push(issue);
    byType.set(issue.type, group);
  }

  for (const [type, typeIssues] of byType) {
    process.stdout.write(`  [${type}] (${typeIssues.length})\n`);
    for (const issue of typeIssues) {
      process.stdout.write(`    ${issue.url}\n`);
      process.stdout.write(`    ${issue.detail}\n\n`);
    }
  }
}

function printStatusMatrix(pages: PageData[]): void {
  const urlToPage = new Map<string, PageData>();
  for (const page of pages) urlToPage.set(page.url, page);

  const groups: { representative: string; locales: Map<string, number> }[] = [];
  const assigned = new Set<string>();

  for (const page of pages) {
    if (assigned.has(page.url) || page.hreflangLinks.length === 0) continue;

    const locales = new Map<string, number>();
    const groupUrls = new Set<string>([page.url]);

    for (const link of page.hreflangLinks) {
      if (link.hreflang === 'x-default') continue;
      const target = urlToPage.get(link.href);
      if (target) {
        locales.set(link.hreflang, target.statusCode);
        groupUrls.add(link.href);
      }
    }

    if (locales.size >= 2) {
      groups.push({ representative: page.url, locales });
      for (const url of groupUrls) assigned.add(url);
    }
  }

  if (groups.length === 0) return;

  const allLocales = Array.from(
    new Set(groups.flatMap((g) => Array.from(g.locales.keys()))),
  ).sort();

  const repWidth = Math.min(
    60,
    Math.max(20, ...groups.map((g) => g.representative.length)),
  );
  const colWidth = 7;

  process.stdout.write('\nStatus Code Matrix:\n');
  const header =
    'URL'.padEnd(repWidth) + allLocales.map((l) => l.padStart(colWidth)).join('');
  process.stdout.write(`  ${header}\n`);
  process.stdout.write(`  ${'-'.repeat(header.length)}\n`);

  for (const group of groups) {
    const row = group.representative.padEnd(repWidth);
    const cols = allLocales
      .map((locale) => {
        const code = group.locales.get(locale);
        const cell = code !== undefined ? String(code) : '-';
        return (code !== 200 && code !== undefined ? `${cell}!` : cell).padStart(colWidth);
      })
      .join('');
    process.stdout.write(`  ${row}${cols}\n`);
  }

  process.stdout.write('\n');
}

async function runRenderDiffs(
  pages: PageData[],
  options: { userAgent: string; concurrency: number },
): Promise<RenderDiff[]> {
  const renderOptions: RenderOptions = { userAgent: options.userAgent };
  const diffs: RenderDiff[] = [];

  for (let i = 0; i < pages.length; i += options.concurrency) {
    const batch = pages.slice(i, i + options.concurrency);
    const batchResults = await Promise.all(
      batch.map(async (page) => {
        if (page.statusCode !== 200) return null;
        const rendered = await fetchPageRendered(page.url, renderOptions);
        return comparePageData(page, rendered);
      }),
    );
    for (const diff of batchResults) {
      if (diff) diffs.push(diff);
    }
  }

  return diffs;
}

function printRenderDiffs(diffs: RenderDiff[]): void {
  const active = diffs.filter((d) => d.hasDiff);
  if (active.length === 0) {
    process.stdout.write('Render check: raw HTML matches fully-rendered DOM for all pages.\n');
    return;
  }

  process.stdout.write(`\nRender Diffs (${active.length} page(s) differ between raw HTML and JS-rendered DOM):\n\n`);
  for (const diff of active) {
    process.stdout.write(`  ${diff.url}\n`);
    if (diff.hreflangOnlyInJs.length > 0) {
      process.stdout.write(`    hreflang only in JS render (invisible to bots):\n`);
      for (const link of diff.hreflangOnlyInJs) {
        process.stdout.write(`      ${link.hreflang} → ${link.href}\n`);
      }
    }
    if (diff.hreflangOnlyInRaw.length > 0) {
      process.stdout.write(`    hreflang only in raw HTML (removed after render):\n`);
      for (const link of diff.hreflangOnlyInRaw) {
        process.stdout.write(`      ${link.hreflang} → ${link.href}\n`);
      }
    }
    if (diff.canonicalChanged) {
      process.stdout.write(
        `    canonical changed: raw="${diff.rawCanonical ?? 'none'}" → rendered="${diff.renderedCanonical ?? 'none'}"\n`,
      );
    }
    process.stdout.write('\n');
  }
}

program.parse(process.argv);
