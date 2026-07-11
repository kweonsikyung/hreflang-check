import type { Metadata } from 'next';
import './globals.css';

const BASE_URL = 'https://kweonsikyung.github.io/hreflang-check';

export const metadata: Metadata = {
  title: 'hreflang-check — Multilingual SEO Verification',
  description:
    'Crawl your live site the way Googlebot does. Verify hreflang tags, canonicals, and locale routing in CI.',
  openGraph: {
    title: 'hreflang-check',
    description: 'Catch multilingual SEO bugs before Googlebot does.',
    type: 'website',
    url: BASE_URL,
  },
  alternates: {
    canonical: BASE_URL,
    languages: {
      'en': BASE_URL,
      'ko': `${BASE_URL}/ko`,
      'x-default': BASE_URL,
    },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
