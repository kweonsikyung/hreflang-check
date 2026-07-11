'use client';

import { useState } from 'react';

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={copy}
      className="copy-btn absolute right-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-md text-xs font-mono
        bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200
        border border-white/10 transition-all duration-150"
    >
      {copied ? '✓ copied' : 'copy'}
    </button>
  );
}
