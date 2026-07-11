import Terminal from '@/components/Terminal';
import CopyButton from '@/components/CopyButton';

const CHECKS = [
  {
    icon: '⇄',
    title: 'Hreflang symmetry',
    desc: 'If page A points to page B, B must point back. One-sided links are silently ignored by search engines.',
    accent: 'purple',
  },
  {
    icon: '⊕',
    title: 'Canonical integrity',
    desc: "Catches missing canonicals and the subtle conflict where canonical points elsewhere while hreflang self-references — a direct contradiction Googlebot can't resolve.",
    accent: 'cyan',
  },
  {
    icon: '▤',
    title: 'Status code matrix',
    desc: 'Fetches every locale × page combination and surfaces asymmetries. One locale returning 404 while others return 200 is immediately visible.',
    accent: 'purple',
  },
  {
    icon: '↪',
    title: 'Redirect chains',
    desc: 'Traces every redirect hop. Flags loops, 2+ hop chains that drain crawl budget, and canonical mismatches at the redirect destination.',
    accent: 'cyan',
  },
  {
    icon: '◑',
    title: 'Raw vs. rendered diff',
    desc: 'Optional Playwright mode diffs raw HTML against the fully-rendered DOM. Catches hreflang tags that only exist after JS runs — invisible to bots.',
    accent: 'purple',
  },
];

const ISSUES = [
  ['missing-reciprocal', 'A → B exists but B → A does not'],
  ['missing-x-default', 'hreflang links present but no x-default'],
  ['missing-locale', 'Expected locale not in hreflang'],
  ['canonical-missing', 'No canonical tag found'],
  ['canonical-conflicts-hreflang', 'Canonical contradicts hreflang self-reference'],
  ['status-non-200', 'URL returned non-200 status'],
  ['status-asymmetry', 'Same page, different status codes across locales'],
  ['redirect-loop', 'Redirect cycles back to itself'],
  ['redirect-too-many-hops', '2+ redirect hops'],
  ['redirect-canonical-mismatch', 'Redirect destination ≠ canonical'],
];

const INSTALL_CMD = 'npx hreflang-check check --sitemap https://example.com/sitemap.xml --locales en,ko,ja';

export default function Home() {
  return (
    <div className="relative min-h-screen grid-bg">

      {/* Ambient glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-purple-600/8 blur-[120px]" />
        <div className="absolute top-1/2 -right-40 w-[500px] h-[500px] rounded-full bg-cyan-500/6 blur-[100px]" />
        <div className="absolute -bottom-40 left-1/3 w-[400px] h-[400px] rounded-full bg-purple-600/6 blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5 max-w-6xl mx-auto">
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shadow-lg">h</span>
          <span className="font-semibold text-slate-200 text-sm tracking-tight">hreflang-check</span>
        </div>
        <div className="flex items-center gap-6 text-sm text-slate-400">
          <a href="#features" className="hover:text-slate-200 transition-colors">Features</a>
          <a href="#quickstart" className="hover:text-slate-200 transition-colors">Quick start</a>
          <a
            href="https://github.com/kweonsikyung/hreflang-check"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-white/10 hover:border-white/20 hover:bg-white/5 transition-all text-slate-300"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
            </svg>
            GitHub
          </a>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 pt-20 pb-16 px-6 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-xs font-medium mb-8 backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse-slow" />
          v0.1.0 now on npm
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.08] mb-6">
          <span className="text-slate-100">Catch multilingual</span>
          <br />
          <span className="gradient-text text-glow">SEO bugs</span>
          <br />
          <span className="text-slate-100">before Googlebot does.</span>
        </h1>

        <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          hreflang-check crawls your <em className="text-slate-300 not-italic">deployed site</em> with real HTTP requests
          and verifies hreflang tags, canonical URLs, and locale routing —
          the same way a search engine would. Not your source code. Your live production HTML.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-16">
          <div className="code-block relative flex items-center gap-3 px-5 py-3.5 rounded-xl bg-black/50 border border-white/10 font-mono text-sm text-slate-200 w-full sm:w-auto backdrop-blur-sm">
            <span className="text-purple-400 select-none">$</span>
            <span>npx hreflang-check check --sitemap &lt;url&gt;</span>
            <CopyButton text="npx hreflang-check check --sitemap https://example.com/sitemap.xml" />
          </div>
          <a
            href="https://github.com/kweonsikyung/hreflang-check"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white/5 hover:bg-white/8 border border-white/10 hover:border-white/20 text-sm text-slate-300 hover:text-slate-100 transition-all whitespace-nowrap"
          >
            View on GitHub →
          </a>
        </div>

        {/* Terminal */}
        <div className="animate-float">
          <Terminal />
        </div>
      </section>

      {/* Why section */}
      <section className="relative z-10 py-24 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-medium text-purple-400 uppercase tracking-widest mb-3">The problem</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4">
            Source-code linters can&apos;t see this
          </h2>
          <p className="text-slate-400 max-w-xl mx-auto">
            These bugs live between your config file and what Googlebot actually receives.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { icon: '🌐', text: 'CDN caches the wrong locale response at a URL' },
            { icon: '⚡', text: 'hreflang tags injected by client-side JS — invisible to bots' },
            { icon: '💀', text: 'Locale page exists in code but 404s in production' },
            { icon: '🔄', text: 'next-sitemap XML is correct but the pages serve wrong tags' },
            { icon: '🚦', text: 'Redirects that work locally break at the CDN layer' },
            { icon: '🔗', text: 'Asymmetric hreflang pairs silently invalidated by Google' },
          ].map((item, i) => (
            <div key={i} className="glass-card p-5 flex gap-4 items-start">
              <span className="text-2xl mt-0.5 shrink-0">{item.icon}</span>
              <p className="text-sm text-slate-300 leading-relaxed">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 py-24 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-medium text-cyan-400 uppercase tracking-widest mb-3">What it checks</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100">
            Five layers of verification
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {CHECKS.map((check, i) => (
            <div
              key={i}
              className={`glass-card p-6 ${i === 4 ? 'sm:col-span-2 lg:col-span-1' : ''}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-4 ${
                check.accent === 'purple'
                  ? 'bg-purple-500/15 text-purple-400 border border-purple-500/20'
                  : 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/20'
              }`}>
                {check.icon}
              </div>
              <h3 className="font-semibold text-slate-100 mb-2">{check.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{check.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Issue types */}
      <section className="relative z-10 py-24 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-12">
          <p className="text-xs font-medium text-purple-400 uppercase tracking-widest mb-3">Issue types</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100">
            10 distinct checks
          </h2>
        </div>

        <div className="terminal max-w-3xl mx-auto">
          <div className="terminal-header">
            <span className="terminal-dot bg-red-500/80" />
            <span className="terminal-dot bg-yellow-500/80" />
            <span className="terminal-dot bg-green-500/80" />
            <span className="ml-3 text-xs text-slate-500 font-mono">issue types</span>
          </div>
          <div className="p-5 font-mono text-sm space-y-2">
            {ISSUES.map(([type, desc], i) => (
              <div key={i} className="flex gap-4 group">
                <span className="text-amber-400 shrink-0 text-xs leading-6 group-hover:text-amber-300 transition-colors">
                  {type}
                </span>
                <span className="text-slate-500 text-xs leading-6 group-hover:text-slate-400 transition-colors">
                  — {desc}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quick start */}
      <section id="quickstart" className="relative z-10 py-24 px-6 max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-xs font-medium text-cyan-400 uppercase tracking-widest mb-3">Quick start</p>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4">Zero config. Drop into CI.</h2>
          <p className="text-slate-400">No installation required. Exits non-zero on any failed check.</p>
        </div>

        <div className="space-y-4 max-w-3xl mx-auto">
          {[
            {
              label: 'Check from a sitemap',
              code: 'npx hreflang-check check --sitemap https://example.com/sitemap.xml --locales en,ko,ja',
            },
            {
              label: 'Specific URLs',
              code: 'npx hreflang-check check \\\n  --url https://example.com/en/about \\\n  --url https://example.com/ko/about',
            },
            {
              label: 'JSON output (for CI pipelines)',
              code: 'npx hreflang-check check --sitemap https://example.com/sitemap.xml --format json | jq \'.issues\'',
            },
            {
              label: 'Auto-detect locales from Next.js config',
              code: 'npx hreflang-check check --sitemap https://example.com/sitemap.xml --next-config ./next.config.mjs',
            },
            {
              label: 'Compare raw HTML vs. Playwright-rendered DOM',
              code: 'npx hreflang-check check --sitemap https://example.com/sitemap.xml --render',
            },
          ].map((item, i) => (
            <div key={i} className="glass-card overflow-hidden">
              <div className="px-5 py-2.5 border-b border-white/5 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-mono">{item.label}</span>
              </div>
              <div className="code-block relative px-5 py-4 group">
                <pre className="text-sm text-slate-200 font-mono overflow-x-auto whitespace-pre-wrap break-all pr-16">
                  <span className="text-purple-400 select-none">$ </span>{item.code}
                </pre>
                <CopyButton text={item.code.replace(/\\\n\s+/g, ' ')} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* GitHub Actions */}
      <section className="relative z-10 py-24 px-6 max-w-5xl mx-auto">
        <div className="glass-card p-8 sm:p-12 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-600/5 to-cyan-600/5 pointer-events-none" />
          <div className="relative">
            <div className="flex items-start gap-6 mb-8">
              <div className="w-12 h-12 rounded-xl bg-slate-800 border border-white/10 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-100 mb-2">Add to GitHub Actions</h2>
                <p className="text-slate-400 text-sm">One step. Fails the workflow like any other test.</p>
              </div>
            </div>

            <div className="code-block relative terminal rounded-xl overflow-hidden group">
              <div className="terminal-header">
                <span className="terminal-dot bg-red-500/80" />
                <span className="terminal-dot bg-yellow-500/80" />
                <span className="terminal-dot bg-green-500/80" />
                <span className="ml-3 text-xs text-slate-500">.github/workflows/seo-check.yml</span>
                <CopyButton text={`- name: Verify multilingual SEO
  run: |
    npx hreflang-check check \\
      --sitemap https://www.example.com/sitemap.xml \\
      --locales en,ko,ja \\
      --report hreflang-report.html

- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: hreflang-report
    path: hreflang-report.html`} />
              </div>
              <pre className="p-5 text-sm font-mono overflow-x-auto leading-6">
                <span className="text-slate-500">{'# .github/workflows/seo-check.yml\n'}</span>
                <span className="text-cyan-400">{'- name'}</span>
                <span className="text-slate-300">{': Verify multilingual SEO\n'}</span>
                <span className="text-cyan-400">{'  run'}</span>
                <span className="text-slate-300">{':\n'}</span>
                <span className="text-slate-300">{'    npx hreflang-check check \\\n'}</span>
                <span className="text-slate-300">{'      '}</span>
                <span className="text-purple-400">{'--sitemap'}</span>
                <span className="text-slate-300">{' https://www.example.com/sitemap.xml \\\n'}</span>
                <span className="text-slate-300">{'      '}</span>
                <span className="text-purple-400">{'--locales'}</span>
                <span className="text-slate-300">{' en,ko,ja \\\n'}</span>
                <span className="text-slate-300">{'      '}</span>
                <span className="text-purple-400">{'--report'}</span>
                <span className="text-slate-300">{' hreflang-report.html\n\n'}</span>
                <span className="text-cyan-400">{'- uses'}</span>
                <span className="text-slate-300">{': actions/upload-artifact@v4\n'}</span>
                <span className="text-cyan-400">{'  if'}</span>
                <span className="text-slate-300">{': always()\n'}</span>
                <span className="text-cyan-400">{'  with'}</span>
                <span className="text-slate-300">{':\n'}</span>
                <span className="text-cyan-400">{'    name'}</span>
                <span className="text-slate-300">{': hreflang-report\n'}</span>
                <span className="text-cyan-400">{'    path'}</span>
                <span className="text-slate-300">{': hreflang-report.html'}</span>
              </pre>
            </div>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <section className="relative z-10 py-24 px-6 text-center max-w-2xl mx-auto">
        <div className="mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-2xl font-bold text-white mx-auto mb-6 shadow-2xl animate-float">
            h
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-100 mb-4">
            Start verifying now
          </h2>
          <p className="text-slate-400">
            No account. No config file. Just a URL and a locale list.
          </p>
        </div>

        <div className="code-block relative flex items-center gap-3 px-5 py-4 rounded-xl bg-black/60 border border-white/10 font-mono text-sm text-slate-200 max-w-xl mx-auto group">
          <span className="text-purple-400 select-none">$</span>
          <span className="break-all">{INSTALL_CMD}</span>
          <CopyButton text={INSTALL_CMD} />
        </div>

        <div className="mt-12 pt-12 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600">
          <span>MIT License © kweonsikyung</span>
          <div className="flex items-center gap-5">
            <a
              href="https://github.com/kweonsikyung/hreflang-check"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-400 transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://www.npmjs.com/package/hreflang-check"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-400 transition-colors"
            >
              npm
            </a>
            <a href="https://github.com/kweonsikyung/hreflang-check/blob/main/README.md" className="hover:text-slate-400 transition-colors">
              Docs
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
