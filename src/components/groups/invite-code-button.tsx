"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

type InviteCodeButtonProps = {
  code: string;
  className?: string;
};

export function InviteCodeButton({ code, className = "" }: InviteCodeButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 font-mono text-xs tracking-wider text-zinc-700 transition hover:bg-zinc-100 ${className}`}
      aria-label={`Copy invite code ${code}`}
    >
      {code}
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden />
      ) : (
        <Copy className="h-3.5 w-3.5 text-zinc-400" aria-hidden />
      )}
    </button>
  );
}