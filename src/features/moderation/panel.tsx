"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Ban, Check, Loader2, PencilLine, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { decideFileAction, decideProductAction } from "./actions";

/** Approve / reject / block one file. Approve copies it out of quarantine. */
export function FileDecision({ fileId, canApprove, malicious }: { fileId: string; canApprove: boolean; malicious: boolean }) {
  const t = useTranslations("moderation");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (decision: "approve" | "reject" | "block") =>
    start(async () => {
      setError(null);
      const res = await decideFileAction({ fileId, decision });
      if (!res.ok) setError(res.error);
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!malicious && (
        <Button size="sm" onClick={() => run("approve")} disabled={pending || !canApprove}>
          {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Check className="size-3.5" aria-hidden />} {t("approveFile")}
        </Button>
      )}
      <Button size="sm" variant="secondary" onClick={() => run("reject")} disabled={pending}>
        <X className="size-3.5" aria-hidden /> {t("rejectFile")}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => run("block")} disabled={pending} className="text-error">
        <Ban className="size-3.5" aria-hidden /> {t("blockFile")}
      </Button>
      {!canApprove && !malicious && <span className="text-xs text-ink-muted">{t("notScanned")}</span>}
      {error && <span className="text-xs text-error" role="alert">{error}</span>}
    </div>
  );
}

/** Final decision on the software itself, with an optional note for the maker. */
export function ProductDecision({ productId, title }: { productId: string; title: string }) {
  const t = useTranslations("moderation");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (decision: "approve" | "needs_changes" | "reject") =>
    start(async () => {
      setError(null);
      const res = await decideProductAction({ productId, decision, note });
      if (!res.ok) setError(res.error);
    });
  return (
    <div className="space-y-2">
      <label className="block text-xs text-ink-muted" htmlFor={`note-${productId}`}>
        {t("note")}
      </label>
      <textarea
        id={`note-${productId}`}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={1000}
        placeholder={t("notePlaceholder")}
        className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus-visible:border-primary-border focus-visible:outline-none"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => run("approve")} disabled={pending} aria-label={t("approveNamed", { title })}>
          {pending ? <Loader2 className="size-3.5 animate-spin" aria-hidden /> : <Check className="size-3.5" aria-hidden />} {t("approve")}
        </Button>
        <Button size="sm" variant="secondary" onClick={() => run("needs_changes")} disabled={pending}>
          <PencilLine className="size-3.5" aria-hidden /> {t("needsChanges")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => run("reject")} disabled={pending} className="text-error">
          <X className="size-3.5" aria-hidden /> {t("reject")}
        </Button>
        {error && <span className="text-xs text-error" role="alert">{error}</span>}
      </div>
    </div>
  );
}
