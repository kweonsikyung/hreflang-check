'use client';

import { useEffect, useState } from 'react';

const LINES = [
  { delay: 0,    text: '$ npx hreflang-check check --sitemap https://example.com/sitemap.xml --locales en,ko,ja', type: 'cmd' },
  { delay: 800,  text: 'Parsing sitemap: https://example.com/sitemap.xml', type: 'info' },
  { delay: 1400, text: 'Fetching 9 URL(s)...', type: 'info' },
  { delay: 2200, text: '', type: 'blank' },
  { delay: 2300, text: 'Pages fetched:', type: 'label' },
  { delay: 2400, text: '   200  https://example.com/en/about', type: 'ok' },
  { delay: 2500, text: '   200  https://example.com/ko/about', type: 'ok' },
  { delay: 2600, text: '   404  https://example.com/ja/about !', type: 'error' },
  { delay: 2700, text: '   200  https://example.com/en/pricing', type: 'ok' },
  { delay: 2800, text: '   200  https://example.com/ko/pricing', type: 'ok' },
  { delay: 2900, text: '   200  https://example.com/ja/pricing', type: 'ok' },
  { delay: 3100, text: '', type: 'blank' },
  { delay: 3200, text: 'Status Code Matrix:', type: 'label' },
  { delay: 3300, text: '  URL                                  en     ko     ja', type: 'header' },
  { delay: 3400, text: '  ──────────────────────────────────────────────────────', type: 'dim' },
  { delay: 3500, text: '  https://example.com/about          200    200   404!', type: 'matrix-err' },
  { delay: 3600, text: '  https://example.com/pricing        200    200    200', type: 'matrix-ok' },
  { delay: 3800, text: '', type: 'blank' },
  { delay: 3900, text: 'Issues found: 2', type: 'warn' },
  { delay: 4000, text: '', type: 'blank' },
  { delay: 4100, text: '  [missing-reciprocal] (1)', type: 'issue-type' },
  { delay: 4200, text: '    https://example.com/en/about', type: 'issue-url' },
  { delay: 4300, text: '    ja/about does not link back to en/about', type: 'issue-detail' },
  { delay: 4400, text: '', type: 'blank' },
  { delay: 4500, text: '  [status-non-200] (1)', type: 'issue-type' },
  { delay: 4600, text: '    https://example.com/ja/about', type: 'issue-url' },
  { delay: 4700, text: '    HTTP 404', type: 'issue-detail' },
];

const colorMap: Record<string, string> = {
  cmd: 'text-purple-400',
  info: 'text-slate-400',
  label: 'text-slate-300 font-medium',
  header: 'text-slate-400',
  dim: 'text-slate-600',
  ok: 'text-emerald-400',
  error: 'text-red-400',
  warn: 'text-amber-400 font-medium',
  blank: '',
  'matrix-ok': 'text-slate-300',
  'matrix-err': 'text-red-400',
  'issue-type': 'text-amber-400',
  'issue-url': 'text-slate-300',
  'issue-detail': 'text-slate-500',
};

export default function Terminal() {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    const timers = LINES.map((line, i) =>
      setTimeout(() => setVisibleCount(i + 1), line.delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div className="terminal w-full max-w-2xl mx-auto shadow-2xl glow-purple">
      <div className="terminal-header">
        <span className="terminal-dot bg-red-500/80" />
        <span className="terminal-dot bg-yellow-500/80" />
        <span className="terminal-dot bg-green-500/80" />
        <span className="ml-3 text-xs text-slate-500 font-mono">hreflang-check</span>
      </div>
      <div className="p-5 text-sm font-mono leading-6 min-h-[420px]">
        {LINES.slice(0, visibleCount).map((line, i) => (
          <div key={i} className={colorMap[line.type] ?? ''}>
            {line.text || ' '}
            {i === visibleCount - 1 && line.type !== 'blank' && (
              <span className="inline-block w-[2px] h-[14px] bg-purple-400 ml-[2px] animate-blink align-middle" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
