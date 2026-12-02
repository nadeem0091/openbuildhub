"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Ban, Check, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { resolveReportAction } from "./actions";

/** Moderator decision on one reported thing (all its open reports get the same answer). */
export function ResolveReport({ reportId }: { reportId: string }) {
  const t = useTranslations("reports");
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (decision: "confirm" | "dismiss", action: "none" | "hide") =>
    start(async () => {
      setError(null);
      const res = await resolveReportAction({ reportId, decision, action, note });
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  return (
    <div className="space-y-2">
      <label htmlFor={`note-${reportId}`} className="sr-only">{t("note")}</label>
      <input id={`note-${reportId}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t("note")} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary-border" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => run("confirm", "hide")} className="bg-none bg-error text-on-accent">
          <Ban className="size-3.5" aria-hidden /> {t("confirmHide")}
        </Button>
        <Button size="sm" variant="secondary" disabled={pending} onClick={() => run("confirm", "none")}>
          <Check className="size-3.5" aria-hidden /> {t("confirmOnly")}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run("dismiss", "none")}>
          <X className="size-3.5" aria-hidden /> {t("dismiss")}
        </Button>
      </div>
      {error && <p className="text-[13px] text-error" role="alert">{error}</p>}
    </div>
  );
}
