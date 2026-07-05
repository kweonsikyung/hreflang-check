# CLAUDE.md

This file provides guidance to Claude Code when working on this repository.

## Project Overview

**hreflang-check** is an open-source CLI tool that crawls a _deployed_ website like a search engine bot would, and verifies multilingual SEO integrity: hreflang tags, canonical URLs, status codes, and redirect chains.

**Core positioning**: This is NOT a source-code linter. It does not read your Next.js/React source files. It sends real HTTP requests to your live (or staging) URLs and inspects the actual HTML response — the same thing Googlebot sees. This is what makes it different from tools like `next-seo` or `next-sitemap`, which only help you _configure_ SEO metadata but never verify what actually gets served (CDN caching bugs, client-side-only metadata injection, broken redirects, etc. are invisible to source analysis but visible here).

Read the full rationale in `/docs/PLANNING.md` (Korean planning doc) if present, or ask the user for it — it explains why this problem space was chosen over alternatives (source-code hreflang helpers, sitemap generators, dashboards) and why those alternatives were rejected as insufficiently differentiated.

## Design Principles (non-negotiable)

1. **Core has zero framework dependency.** All crawling/validation logic lives in `packages/core` and must work against any website regardless of stack. Next.js-specific conveniences are opt-in adapters, never baked into core.
2. **No JS execution by default.** The default check mode fetches raw HTML only (no headless browser). This keeps the tool fast and dependency-light, and — critically — it's also the correct behavior, since it's what most crawlers actually see. Full rendering via Playwright is a separate, explicitly opt-in package (`packages/render` or similar), never a default dependency.
3. **CI-first.** Every command must support a non-interactive mode with a meaningful non-zero exit code on failure, and a `--format json` output. Assume the primary consumer is a GitHub Actions step, not a human staring at a terminal.
4. **Minimal dependencies.** Prefer Node's built-in `fetch` over HTTP client libraries. Use `cheerio` for HTML parsing (not a full DOM/browser). Avoid adding a dependency unless it removes significant hand-rolled complexity.
5. **Monorepo, but don't over-engineer it.** Use pnpm workspaces. Start with `packages/core` and `packages/cli` only. Do not scaffold `packages/next`, `packages/render`, or the GitHub Action wrapper until Phase 1 (see roadmap below) is functionally complete and tested.

## Repository Structure (target)

```
hreflang-check/
├── packages/
│   ├── core/              # crawler, validators, report data model — framework-agnostic
│   │   ├── src/
│   │   │   ├── crawler.ts       # sitemap parsing, URL discovery, fetch orchestration
│   │   │   ├── validators/
│   │   │   │   ├── hreflang.ts      # symmetry check, x-default check
│   │   │   │   ├── canonical.ts     # self-reference / hreflang conflict check
│   │   │   │   └── status-code.ts   # locale × page status matrix
│   │   │   └── report.ts        # shared result types
│   │   └── package.json
│   └── cli/                # commander-based CLI, imports core
│       ├── src/
│       │   └── index.ts
│       └── package.json
├── docs/
├── package.json             # workspace root
├── pnpm-workspace.yaml
├── README.md
└── CLAUDE.md
```

## Tech Stack

- TypeScript, strict mode on
- Node 18+ (relies on built-in `fetch`)
- `cheerio` for HTML parsing
- `commander` for CLI argument parsing
- `tsup` for building (dual ESM/CJS output)
- `vitest` for testing
- Do NOT add `playwright`, `puppeteer`, or any headless browser to `packages/core` or `packages/cli` dependencies. If/when full-render mode is built, it goes in a separate opt-in package.

## Phase 1 Scope (build this first, nothing else)

Implement exactly these features before touching anything else:

1. **Input**: accept either a sitemap.xml URL or an explicit list of URLs, plus a `--locales` flag (comma-separated locale codes).
2. **Status code matrix**: fetch every (page × locale) URL combination, report status codes, flag asymmetries (e.g. `ko` is 200 but `ja` is 404 for what should be the same page).
3. **Hreflang extraction & symmetry check**: parse `<link rel="alternate" hreflang="...">` from raw HTML (no JS execution). Verify that if page A declares an alternate pointing to page B, page B reciprocally points back to A. Flag missing `x-default`.
4. **Canonical check**: verify canonical tag exists, and flag when canonical conflicts with hreflang self-reference (e.g. a page's canonical points to a different locale than itself).
5. **Output**: human-readable table to stdout by default; `--format json` for machine consumption; non-zero exit code if any check fails.

Do not implement redirect chain analysis, HTML report generation, Playwright rendering, or the Next.js adapter until Phase 1 above is complete, tested, and has a working `npx hreflang-check check --url ... --locales ...` example that runs end to end.

## Commands (once scaffolded)

```bash
pnpm install
pnpm build              # builds all packages via tsup
pnpm test               # vitest across workspace
pnpm --filter cli dev   # run CLI in watch mode for local testing
```

(Adjust this section once the actual package.json scripts exist — keep it in sync.)

## Conventions

- Every validator in `packages/core/src/validators/` exports a pure function taking parsed data in and returning a typed result (`{ pass: boolean, message: string, ... }`) — no I/O inside validators. All fetching happens in `crawler.ts`. This keeps validators unit-testable without network mocking.
- Write unit tests for every validator using fixture HTML strings, not live network calls.
- Keep CLI output logic separate from core logic — `packages/cli` should be a thin presentation layer over `packages/core`.
- User-Agent string used for crawling should be clearly identifiable and configurable (default to something like `hreflang-check/<version>`), not spoofed as Googlebot by default — spoofing should be an explicit opt-in flag with a comment explaining why (some sites serve different content to known bot UAs, which is itself worth detecting).

## What NOT to build right now

- No dashboard, no server component, no database. This project is a stateless CLI. If asked to add persistence/a web dashboard, push back and confirm scope with the user first — this was explicitly deprioritized during planning due to hosting cost and maintenance burden for a free OSS tool.
- No ESLint plugin.
- No Next.js-specific config auto-detection until Phase 1 is stable.
