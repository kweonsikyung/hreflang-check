# hreflang-check

Verify hreflang, canonical & locale routing on your **live site** — the way a search bot would. Catches multilingual SEO bugs that source-code linting can't.

[![npm version](https://img.shields.io/npm/v/hreflang-check.svg)](https://www.npmjs.com/package/hreflang-check)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

## Why this exists

Most multilingual SEO tools help you _write_ correct `hreflang`/`canonical` tags in your source code. None of them tell you whether what actually gets served to Googlebot in production matches what you intended.

In practice, multilingual SEO breaks in ways source-code review never catches:

- A CDN caches the wrong locale response and serves the wrong language at a given URL
- `hreflang` tags are injected client-side only, invisible to bots that don't execute JS
- Locale pages exist in your codebase but 404 in production due to a routing/deploy mismatch
- `hreflang` pairs are asymmetric — page A points to page B, but B doesn't point back
- `canonical` silently conflicts with `hreflang`, telling search engines to ignore a page you meant to index

**hreflang-check** doesn't read your source code. It crawls your deployed URLs with real HTTP requests and inspects the raw HTML — the same thing a search engine sees — then fails your CI build if something's wrong.

## Quick start

```bash
npx hreflang-check check --url https://example.com/sitemap.xml --locales ko,en,ja
```

Or against an explicit list of URLs:

```bash
npx hreflang-check check \
  --url https://example.com/about \
  --url https://example.com/pricing \
  --locales ko,en,ja
```

Example output:

```
Pages fetched:
    200  https://example.com/en/about
    200  https://example.com/ko/about
    404  https://example.com/ja/about !

3 page(s) fetched

Status Code Matrix:
  URL                                    en     ko     ja
  --------------------------------------------------------
  https://example.com/en/about          200    200   404!

Issues found: 2

  [missing-reciprocal] (1)
    https://example.com/en/about
    Page declares hreflang "ja" → https://example.com/ja/about but that page does not reciprocate

  [status-non-200] (1)
    https://example.com/ja/about
    HTTP 404
```

## What it checks (Phase 1)

- **Status code matrix** — fetches every `page × locale` combination and flags asymmetries (e.g. one locale returns 404 while others return 200 for what should be the same page)
- **Hreflang symmetry** — verifies that alternate-language links reference each other correctly, and that `x-default` is present
- **Canonical integrity** — verifies canonical tags exist and don't silently conflict with hreflang declarations
- **No-JS by default** — reads raw HTML only, exactly as most crawlers do; catches metadata that only appears after client-side JS runs

## Usage in CI

```yaml
# .github/workflows/seo-check.yml
- name: Verify multilingual SEO
  run: npx hreflang-check check --url https://staging.example.com/sitemap.xml --locales ko,en,ja
```

Exits non-zero on any failed check, so it fails the workflow the same way a test suite would.

## Output formats

```bash
npx hreflang-check check --url ... --locales ... --format json
```

JSON output is designed for piping into other tooling or custom reporting.

## CLI Reference

```
hreflang-check check [options]
```

| Flag | Default | Description |
|---|---|---|
| `--sitemap <url>` | — | Sitemap XML URL to crawl (discovers all page URLs) |
| `--url <url>` | — | Explicit page URL to check — repeatable |
| `--locales <locales>` | — | Expected locale codes, comma-separated (e.g. `en,ko,ja`) |
| `--next-config <path>` | — | Path to next.config.js/mjs — auto-detects `i18n.locales` |
| `--format <format>` | `table` | Output format: `table` or `json` |
| `--report <path>` | — | Write a self-contained HTML report to this path |
| `--render` | off | Fetch each page with Playwright and diff raw HTML vs rendered DOM |
| `--concurrency <n>` | `5` | Max concurrent HTTP requests |
| `--user-agent <ua>` | `hreflang-check/0.1.0` | Custom User-Agent string |
| `--spoof-googlebot` | off | Send Googlebot User-Agent (opt-in — some sites serve different content to known bot UAs) |

Either `--sitemap` or at least one `--url` is required. `--locales` and `--next-config` are optional but enable the missing-locale check.

## What this is _not_

- Not a source-code linter for `generateMetadata` / `next-intl` config — it doesn't read your codebase at all.
- Not a replacement for `next-sitemap` — use that to _generate_ your sitemap, use this to _verify_ what it produces actually serves correctly.
- Not a full-page rendering tool by default — no headless browser, no JS execution, so it's fast and dependency-light. Use the `--render` flag (opt-in, requires `playwright`) to diff raw HTML against the fully-rendered DOM.

## GitHub Actions

Add to your workflow with `uses: ./` (local repo) or point to the published action once released:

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
      - uses: actions/checkout@v4

      - uses: ./
        with:
          sitemap: https://www.example.com/sitemap.xml
          locales: en,ko,ja
          report: ./hreflang-report.html
          fail-on-error: 'true'

      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: hreflang-report
          path: hreflang-report.html
```

**Inputs:**

| Input | Required | Default | Description |
|---|---|---|---|
| `sitemap` | one of sitemap/url | — | Sitemap XML URL |
| `url` | one of sitemap/url | — | Comma-separated page URLs |
| `locales` | no | — | Expected locale codes (e.g. `en,ko,ja`) |
| `format` | no | `table` | `table` or `json` |
| `report` | no | — | Path to write HTML report |
| `render` | no | `false` | Diff raw HTML vs Playwright-rendered DOM (requires playwright) |
| `next-config` | no | — | Path to next.config.js/mjs — auto-detects locales from i18n config |
| `fail-on-error` | no | `true` | Fail action on any issue |

## Roadmap

- [x] Phase 1 — status code matrix, hreflang symmetry, canonical integrity, JSON/table output
- [x] Phase 2 — redirect chain analysis, static HTML report generation, official GitHub Action
- [x] Phase 3 — opt-in full-render mode via `--render` flag (`@hreflang-check/render`)
- [x] Phase 4 — Next.js config auto-detection via `--next-config` flag (`@hreflang-check/next`)

## Contributing

Issues and PRs welcome. See `CLAUDE.md` for architectural conventions if you're using Claude Code to contribute.

## License

MIT
