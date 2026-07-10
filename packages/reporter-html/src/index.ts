import type { CheckResult, PageData, RedirectChain } from '@hreflang-check/core';
import type { RenderDiff } from '@hreflang-check/render';

export function generateHtmlReport(result: CheckResult, renderDiffs?: RenderDiff[]): string {
  const { pages, issues, redirectChains } = result;
  const failCount = issues.length;
  const passRate = pages.length > 0 ? Math.round((pages.filter((p) => p.statusCode === 200).length / pages.length) * 100) : 0;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>hreflang-check Report</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;line-height:1.6;color:#111;background:#f5f5f5}
.wrap{max-width:1100px;margin:0 auto;padding:32px 24px}
h1{font-size:22px;font-weight:700;margin-bottom:4px}
h2{font-size:16px;font-weight:600;margin:32px 0 12px;color:#333}
.meta{font-size:13px;color:#666;margin-bottom:28px}
.summary{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px}
.card{background:#fff;border:1px solid #e0e0e0;border-radius:8px;padding:16px 20px;min-width:130px}
.card .label{font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#888;margin-bottom:4px}
.card .value{font-size:28px;font-weight:700}
.pass{color:#16a34a}.fail{color:#dc2626}.neutral{color:#374151}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e0e0e0;border-radius:8px;overflow:hidden;font-size:13px}
th{text-align:left;padding:9px 12px;font-size:11px;text-transform:uppercase;letter-spacing:.05em;background:#f9fafb;border-bottom:1px solid #e0e0e0;color:#555}
td{padding:9px 12px;border-bottom:1px solid #f0f0f0;vertical-align:top}
tr:last-child td{border-bottom:none}
tr.issue-row{background:#fff8f8}
.badge{display:inline-block;padding:1px 7px;border-radius:4px;font-size:11px;font-weight:500}
.badge-pass{background:#dcfce7;color:#15803d}
.badge-fail{background:#fee2e2;color:#dc2626}
.badge-warn{background:#fef3c7;color:#b45309}
.mono{font-family:monospace;font-size:12px;word-break:break-all}
.chain{font-family:monospace;font-size:12px;color:#555}
.empty{color:#888;font-size:13px;padding:16px;text-align:center}
.section{margin-bottom:8px}
</style>
</head>
<body>
<div class="wrap">
  <h1>hreflang-check Report</h1>
  <p class="meta">Generated ${new Date().toISOString()} &middot; ${pages.length} pages fetched</p>

  <div class="summary">
    <div class="card">
      <div class="label">Status</div>
      <div class="value ${result.pass ? 'pass' : 'fail'}">${result.pass ? 'PASS' : 'FAIL'}</div>
    </div>
    <div class="card">
      <div class="label">Pages</div>
      <div class="value neutral">${pages.length}</div>
    </div>
    <div class="card">
      <div class="label">Issues</div>
      <div class="value ${failCount > 0 ? 'fail' : 'pass'}">${failCount}</div>
    </div>
    <div class="card">
      <div class="label">200 OK rate</div>
      <div class="value ${passRate === 100 ? 'pass' : 'fail'}">${passRate}%</div>
    </div>
  </div>

  <div class="section">
    <h2>Issues ${failCount === 0 ? '<span class="badge badge-pass">All clear</span>' : `<span class="badge badge-fail">${failCount} found</span>`}</h2>
    ${renderIssuesTable(issues)}
  </div>

  <div class="section">
    <h2>Status Code Matrix</h2>
    ${renderMatrix(pages)}
  </div>

  <div class="section">
    <h2>Redirect Chains</h2>
    ${renderRedirectTable(redirectChains)}
  </div>

  ${renderDiffs ? `
  <div class="section">
    <h2>JS Render Diffs ${renderDiffs.some((d) => d.hasDiff) ? '<span class="badge badge-fail">diffs found</span>' : '<span class="badge badge-pass">no diffs</span>'}</h2>
    ${renderRenderDiffsTable(renderDiffs)}
  </div>` : ''}

  <div class="section">
    <h2>All Pages</h2>
    ${renderPagesTable(pages)}
  </div>
</div>
</body>
</html>`;
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function renderIssuesTable(issues: CheckResult['issues']): string {
  if (issues.length === 0) {
    return '<p class="empty">No issues found.</p>';
  }
  const rows = issues
    .map(
      (i) => `<tr class="issue-row">
        <td><span class="badge badge-fail">${esc(i.type)}</span></td>
        <td class="mono">${esc(i.url)}</td>
        <td>${esc(i.detail)}</td>
      </tr>`,
    )
    .join('');
  return `<table>
    <thead><tr><th>Type</th><th>URL</th><th>Detail</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderMatrix(pages: PageData[]): string {
  const urlToPage = new Map<string, PageData>();
  for (const p of pages) urlToPage.set(p.url, p);

  const groups: { representative: string; locales: Map<string, number> }[] = [];
  const assigned = new Set<string>();

  for (const page of pages) {
    if (assigned.has(page.url) || page.hreflangLinks.length === 0) continue;
    const locales = new Map<string, number>();
    const groupUrls = new Set<string>([page.url]);
    for (const link of page.hreflangLinks) {
      if (link.hreflang === 'x-default') continue;
      const target = urlToPage.get(link.href);
      if (target) { locales.set(link.hreflang, target.statusCode); groupUrls.add(link.href); }
    }
    if (locales.size >= 2) {
      groups.push({ representative: page.url, locales });
      for (const u of groupUrls) assigned.add(u);
    }
  }

  if (groups.length === 0) return '<p class="empty">No hreflang groups detected.</p>';

  const allLocales = Array.from(new Set(groups.flatMap((g) => Array.from(g.locales.keys())))).sort();
  const headerCols = allLocales.map((l) => `<th>${esc(l)}</th>`).join('');
  const rows = groups.map((g) => {
    const cols = allLocales.map((locale) => {
      const code = g.locales.get(locale);
      const cls = code === 200 ? '' : code !== undefined ? ' class="fail"' : '';
      return `<td${cls}>${code ?? '-'}</td>`;
    }).join('');
    return `<tr><td class="mono">${esc(g.representative)}</td>${cols}</tr>`;
  }).join('');

  return `<table>
    <thead><tr><th>URL</th>${headerCols}</tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderRedirectTable(chains: RedirectChain[]): string {
  const active = chains.filter((c) => c.hopCount > 0 || c.hasLoop);
  if (active.length === 0) return '<p class="empty">No redirects detected.</p>';

  const rows = active.map((rc) => {
    const badge = rc.hasLoop
      ? '<span class="badge badge-fail">loop</span>'
      : rc.hopCount >= 2
      ? `<span class="badge badge-warn">${rc.hopCount} hops</span>`
      : `<span class="badge badge-pass">${rc.hopCount} hop</span>`;
    const canonical = rc.canonicalMismatch
      ? `<span class="badge badge-fail">canonical mismatch</span>`
      : '';
    return `<tr>
      <td class="mono">${esc(rc.startUrl)}</td>
      <td class="chain">${rc.chain.map(esc).join(' → ')}</td>
      <td>${badge} ${canonical}</td>
    </tr>`;
  }).join('');

  return `<table>
    <thead><tr><th>Start URL</th><th>Chain</th><th>Status</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderRenderDiffsTable(diffs: RenderDiff[]): string {
  const active = diffs.filter((d) => d.hasDiff);
  if (active.length === 0) {
    return '<p class="empty">Raw HTML matches fully-rendered DOM for all pages.</p>';
  }
  const rows = active.map((diff) => {
    const jsOnly = diff.hreflangOnlyInJs.map((l) => `${esc(l.hreflang)}: ${esc(l.href)}`).join('<br>');
    const rawOnly = diff.hreflangOnlyInRaw.map((l) => `${esc(l.hreflang)}: ${esc(l.href)}`).join('<br>');
    const canonicalRow = diff.canonicalChanged
      ? `<span class="badge badge-fail">canonical changed</span> ${esc(diff.rawCanonical ?? 'none')} → ${esc(diff.renderedCanonical ?? 'none')}`
      : '';
    return `<tr>
      <td class="mono">${esc(diff.url)}</td>
      <td>${jsOnly ? `<span class="badge badge-fail">JS-only</span><br><span class="mono">${jsOnly}</span>` : '<span style="color:#aaa">—</span>'}</td>
      <td>${rawOnly ? `<span class="badge badge-warn">raw-only</span><br><span class="mono">${rawOnly}</span>` : '<span style="color:#aaa">—</span>'}</td>
      <td>${canonicalRow || '<span style="color:#aaa">—</span>'}</td>
    </tr>`;
  }).join('');
  return `<table>
    <thead><tr><th>URL</th><th>hreflang in JS only</th><th>hreflang in raw only</th><th>Canonical</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function renderPagesTable(pages: PageData[]): string {
  const rows = pages.map((p) => {
    const badge = p.statusCode === 200
      ? '<span class="badge badge-pass">200</span>'
      : `<span class="badge badge-fail">${p.statusCode || 'ERR'}</span>`;
    const canonical = p.canonical ? `<span class="mono">${esc(p.canonical)}</span>` : '<span style="color:#aaa">—</span>';
    const hreflangCount = p.hreflangLinks.length;
    return `<tr>
      <td class="mono">${esc(p.url)}</td>
      <td>${badge}</td>
      <td>${canonical}</td>
      <td>${hreflangCount > 0 ? hreflangCount : '<span style="color:#aaa">—</span>'}</td>
    </tr>`;
  }).join('');

  return `<table>
    <thead><tr><th>URL</th><th>Status</th><th>Canonical</th><th>hreflang count</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}
