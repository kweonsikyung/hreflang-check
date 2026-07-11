import type { Metadata } from 'next';
import Link from 'next/link';

const BASE_URL = 'https://kweonsikyung.github.io/hreflang-check';

export const metadata: Metadata = {
  title: 'hreflang-check — 다국어 SEO 검증 도구',
  description:
    '구글봇처럼 실제 사이트를 크롤링해서 hreflang, canonical, 로케일 라우팅을 검증합니다.',
  alternates: {
    canonical: `${BASE_URL}/ko`,
    languages: {
      'en': BASE_URL,
      'ko': `${BASE_URL}/ko`,
      'x-default': BASE_URL,
    },
  },
};

export default function KoPage() {
  return (
    <div className="min-h-screen grid-bg flex flex-col items-center justify-center px-6 text-center">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-[600px] h-[600px] rounded-full bg-purple-600/8 blur-[120px]" />
        <div className="absolute top-1/2 -right-40 w-[500px] h-[500px] rounded-full bg-cyan-500/6 blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-xl">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center text-2xl font-bold text-white mx-auto mb-8 shadow-2xl">
          h
        </div>

        <h1 className="text-4xl font-bold text-slate-100 mb-4">
          구글봇이 보는 것과 동일하게
          <br />
          <span className="gradient-text">다국어 SEO를 검증합니다.</span>
        </h1>

        <p className="text-slate-400 mb-8 leading-relaxed">
          hreflang-check는 실제 HTTP 요청을 보내 배포된 사이트를 크롤링하고,
          hreflang 태그, canonical URL, 로케일 라우팅이 올바른지 확인합니다.
        </p>

        <div className="flex items-center justify-center gap-4">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/8 border border-white/10 hover:border-white/20 text-sm text-slate-300 hover:text-slate-100 transition-all"
          >
            ← English
          </Link>
          <a
            href="https://github.com/kweonsikyung/hreflang-check"
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-sm text-purple-300 hover:text-purple-200 transition-all"
          >
            GitHub →
          </a>
        </div>
      </div>
    </div>
  );
}
