"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "next-intl";

export function CopyHash({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);
  const t = useTranslations("common");
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(hash);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* clipboard blocked: the hash is still selectable */
        }
      }}
      className="group flex w-full items-start gap-2 rounded-[8px] border border-line bg-surface-muted p-2 text-left"
      aria-label={copied ? t("hashCopied") : t("copyHash")}
    >
      <code className="min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-ink-2">{hash}</code>
      {copied ? <Check className="size-4 shrink-0 text-emerald" aria-hidden /> : <Copy className="size-4 shrink-0 text-ink-muted group-hover:text-ink" aria-hidden />}
    </button>
  );
}
