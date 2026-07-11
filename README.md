# hreflang-check

> Crawl your **live site** the way Googlebot does, and verify your multilingual SEO is actually correct.

[![npm version](https://img.shields.io/npm/v/hreflang-check.svg)](https://www.npmjs.com/package/hreflang-check)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![CI](https://github.com/kweonsikyung/hreflang-check/actions/workflows/ci.yml/badge.svg)](https://github.com/kweonsikyung/hreflang-check/actions)

**[한국어](./README.ko.md)**

---

Most multilingual SEO tools help you *write* correct `hreflang` and `canonical` tags. **hreflang-check** verifies that what actually gets *served* in production matches your intent — by crawling your deployed URLs with real HTTP requests and inspecting the raw HTML, the same way a search engine does.

It finds bugs that static analysis never can: CDN-cached wrong-locale responses, client-side-only hreflang tags invisible to bots, broken redirects, asymmetric hreflang pairs, and canonicals that silently point search engines away from the page you want indexed.

## Quick start

```bash
npx hreflang-check check --sitemap https://example.com/sitemap.xml --locales en,ko,ja
```

Or pass URLs directly:

```bash
npx hreflang-check check \
  --url https://example.com/en/about \
  --url https://example.com/ko/about \
  --url https://example.com/ja/about
```

Exit code is `0` when all checks pass, `1` when any issue is found — drop it straight into CI.

## What it checks

### Hreflang symmetry

If page A declares an alternate pointing to page B, page B must point back to page A. A one-sided link tells search engines the annotation isn't trustworthy.

Also flags pages that have hreflang links but no `x-default` alternate.

### Canonical integrity

Flags missing canonical tags, and catches the subtle conflict where a page's `<link rel="canonical">` points to a *different* URL than the page itself while the page also self-references in `hreflang` — a direct contradiction that confuses Googlebot about which locale URL represents the page.

### Status code matrix

Fetches every URL across all locales and renders a matrix. Any locale that returns a non-200 status is flagged, and any asymmetry (one locale 200, another 404 for the same logical page) is caught.

```
Status Code Matrix:
  URL                                  en     ko     ja
  -------------------------------------------------------
  https://example.com/about          200    200   404!
  https://example.com/pricing        200    404!  200
```

### Redirect chains

Traces each URL's redirect chain and flags:
- **Redirect loops** — a cycle that never resolves
- **Too many hops** — 2+ redirects (a known crawl budget drain)
- **Canonical mismatch** — the final redirect destination differs from the canonical tag

### Raw HTML vs. rendered DOM (opt-in)

The default mode reads raw HTML — no JavaScript execution. This is intentional: it's what most crawlers actually see. Use `--render` (requires [Playwright](https://playwright.dev)) to also fetch each page in a real browser and diff the two responses, revealing hreflang tags that only exist after JS runs (invisible to bots).

## Example output

```
Pages fetched:
   200  https://example.com/en/about
   200  https://example.com/ko/about
   404  https://example.com/ja/about !

3 page(s) fetched

Status Code Matrix:
  URL                                  en     ko     ja
  -------------------------------------------------------
  https://example.com/about          200    200   404!

Redirect Chains:
  https://example.com/en → https://example.com/en/home → https://example.com/en/index [!]

Issues found: 3

  [missing-reciprocal] (1)
    https://example.com/en/about
    https://example.com/ja/about (hreflang="ja") does not link back to https://example.com/en/about

  [missing-x-default] (1)
    https://example.com/ko/about
    Page has hreflang links but no x-default alternate

  [status-non-200] (1)
    https://example.com/ja/about
    HTTP 404
```

When all checks pass:

```
3 page(s) fetched
All checks passed.
```

## CLI reference

```
hreflang-check check [options]
```

| Flag | Default | Description |
|---|---|---|
| `--sitemap <url>` | — | Sitemap XML URL to crawl. Supports sitemap index files (nested sitemaps). |
| `--url <url>` | — | Explicit page URL to check. Repeatable: `--url ... --url ...` |
| `--locales <locales>` | — | Expected locale codes, comma-separated (e.g. `en,ko,ja`). Enables the missing-locale check. |
| `--next-config <path>` | — | Path to `next.config.js`/`.mjs` — auto-detects `i18n.locales` so you don't need `--locales`. |
| `--format <format>` | `table` | Output format: `table` (human-readable) or `json` (machine-readable). |
| `--report <path>` | — | Write a self-contained HTML report to this file path (e.g. `./report.html`). |
| `--render` | off | Also fetch each page with Playwright and diff raw HTML vs. fully-rendered DOM. Requires `playwright` to be installed. |
| `--concurrency <n>` | `5` | Max concurrent HTTP requests. Increase for large sitemaps, decrease to be polite to staging servers. |
| `--user-agent <ua>` | `hreflang-check/0.1.0` | Custom User-Agent string sent with every request. |
| `--spoof-googlebot` | off | Send the Googlebot User-Agent instead. Some sites serve different content to known bot UAs — this flag lets you detect that. Explicit opt-in only. |

Either `--sitemap` or at least one `--url` is required. All other flags are optional.

## Use in CI

### GitHub Actions (simple)

```yaml
# .github/workflows/seo-check.yml
name: SEO integrity check

on:
  push:
    branches: [main]
  pull_request:

jobs:
  hreflang:
    runs-on: ubuntu-latest
    steps:
      - name: Check hreflang & canonicals
        run: |
          npx hreflang-check check \
            --sitemap https://www.example.com/sitemap.xml \
            --locales en,ko,ja \
            --format json \
            --report hreflang-report.html

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: hreflang-report
          path: hreflang-report.html
```

### GitHub Actions (official action)

```yaml
- uses: kweonsikyung/hreflang-check@v1
  with:
    sitemap: https://www.example.com/sitemap.xml
    locales: en,ko,ja
    report: ./hreflang-report.html
```

**Action inputs:**

| Input | Required | Default | Description |
|---|---|---|---|
| `sitemap` | one of `sitemap`/`url` | — | Sitemap XML URL |
| `url` | one of `sitemap`/`url` | — | Comma-separated explicit page URLs |
| `locales` | no | — | Expected locale codes (e.g. `en,ko,ja`) |
| `format` | no | `table` | `table` or `json` |
| `report` | no | — | Path to write HTML report |
| `render` | no | `false` | Enable Playwright render comparison (requires playwright) |
| `next-config` | no | — | Path to `next.config.js/mjs` to auto-detect locales |
| `fail-on-error` | no | `true` | Fail the action when any issue is found |

## JSON output

Use `--format json` to get machine-readable output suitable for custom tooling, dashboards, or further processing:

```bash
npx hreflang-check check --sitemap https://example.com/sitemap.xml --format json | jq '.issues'
```

```json
{
  "pass": false,
  "pages": [...],
  "redirectChains": [...],
  "issues": [
    {
      "type": "missing-reciprocal",
      "url": "https://example.com/en/about",
      "detail": "https://example.com/ja/about (hreflang=\"ja\") does not link back"
    }
  ]
}
```

## Issue types reference

| Type | What it means |
|---|---|
| `missing-reciprocal` | Page A links to page B with hreflang, but B doesn't link back to A |
| `missing-x-default` | Page has hreflang links but no `x-default` alternate |
| `missing-locale` | A locale you listed in `--locales` has no hreflang entry on the page |
| `canonical-missing` | Page has no `<link rel="canonical">` tag |
| `canonical-conflicts-hreflang` | Canonical points elsewhere while the page self-references in hreflang — contradicts itself |
| `status-non-200` | A URL returned a non-200 HTTP status |
| `status-asymmetry` | The same logical page returns different status codes across locales |
| `redirect-loop` | A redirect chain cycles back on itself |
| `redirect-too-many-hops` | A redirect chain has 2 or more hops |
| `redirect-canonical-mismatch` | The final destination of a redirect differs from the page's canonical |

## Next.js integration

If you use Next.js with `i18n` routing, pass `--next-config` to skip `--locales` — the locales are read directly from your config file:

```bash
npx hreflang-check check \
  --sitemap https://staging.example.com/sitemap.xml \
  --next-config ./next.config.mjs
```

Works with `next.config.js`, `next.config.mjs`, and `next.config.ts`. Falls back to regex parsing if the config can't be dynamically imported (e.g. Next.js isn't installed in the CI environment running the check).

## Playwright render mode

The `--render` flag fetches each page in a real Chromium browser (via Playwright) and diffs the raw HTML response against the fully-rendered DOM. This catches:

- **hreflang tags injected by client-side JS** — present in the browser, invisible to bots
- **canonicals that change after hydration** — a sign of a framework-level misconfiguration

```bash
# Install playwright first
npm install playwright
npx playwright install chromium

npx hreflang-check check \
  --sitemap https://example.com/sitemap.xml \
  --render
```

Render diffs are included in the `--report` HTML output and in `--format json`.

## HTML report

Pass `--report <path>` to generate a self-contained HTML file — no external dependencies, embeds all data inline. Useful for sharing with stakeholders or archiving CI artifacts.

```bash
npx hreflang-check check \
  --sitemap https://example.com/sitemap.xml \
  --locales en,ko,ja \
  --report ./seo-report.html
```

## Why not just use a source-code linter?

Tools like `next-seo`, `next-sitemap`, or ESLint hreflang plugins analyze your *source code*. They can tell you whether you've *configured* things correctly. They cannot tell you whether the configuration actually *works* in production.

**hreflang-check** finds a different class of bugs:

- A CDN caches the wrong locale response at a URL
- `hreflang` tags are injected by client-side JavaScript — present in the browser, invisible to Googlebot
- A locale page exists in your codebase but 404s in production due to a routing or deploy mismatch
- A `next-sitemap` config generates correct XML, but the pages it points to serve incorrect tags
- Redirects that worked locally break on the CDN layer

None of these are detectable without sending real HTTP requests to your live (or staging) environment.

## Roadmap

- [x] Phase 1 — hreflang symmetry, canonical integrity, status code matrix, JSON/table output
- [x] Phase 2 — redirect chain analysis, HTML report generation, GitHub Action
- [x] Phase 3 — opt-in Playwright render mode (`--render`)
- [x] Phase 4 — Next.js config auto-detection (`--next-config`)
- [ ] Phase 5 — `x-robots-tag` / `noindex` detection, locale URL pattern validation

## Contributing

Issues and PRs are welcome. The core validation logic lives in `packages/core/src/validators/` — each validator is a pure function that takes parsed page data and returns typed issues, with no I/O inside. If you want to add a new check, that's the place to start.

See `CLAUDE.md` for architectural conventions.

## License

MIT © [kweonsikyung](https://github.com/kweonsikyung)
