"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import * as Dialog from "@radix-ui/react-dialog";
import { Flag, X } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { fileReportAction } from "./actions";

const REASONS = ["malware", "copyright", "cracked", "scam", "spam", "harassment", "other"] as const;
type Target = "product" | "file" | "review" | "comment" | "idea" | "user";

/** "Report" link that opens a small form. Signed-out visitors are sent to sign in first. */
export function ReportButton({ targetType, targetId, signedIn, next, label, compact }: { targetType: Target; targetId: string; signedIn: boolean; next: string; label?: string; compact?: boolean }) {
  const t = useTranslations("reports");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null);
  const [details, setDetails] = useState("");
  const [done, setDone] = useState<null | "reported" | "quarantined">(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const trigger = cn("inline-flex items-center gap-1.5 text-ink-muted hover:text-ruby", compact ? "text-xs" : "text-sm");

  if (!signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(next)}`} className={trigger}>
        <Flag className="size-3.5" aria-hidden /> {label ?? t("report")}
      </Link>
    );
  }
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setDone(null); setError(null); } }}>
      <Dialog.Trigger className={trigger}>
        <Flag className="size-3.5" aria-hidden /> {label ?? t("report")}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color-mix(in_oklab,var(--c-diamond-black)_55%,transparent)]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,460px)] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-5 shadow-xl">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="font-display text-lg font-semibold text-ink">{t("title")}</Dialog.Title>
            <Dialog.Close className="rounded p-1 text-ink-muted hover:text-ink" aria-label={t("close")}>
              <X className="size-4" aria-hidden />
            </Dialog.Close>
          </div>
          {done ? (
            <Dialog.Description className="mt-3 text-sm text-ink-2" role="status">
              {t(done === "quarantined" ? "thanksHidden" : "thanks")}
            </Dialog.Description>
          ) : (
            <form
              className="mt-3 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!reason) return;
                start(async () => {
                  setError(null);
                  const res = await fileReportAction({ targetType, targetId, reason, details });
                  if (!res.ok) return setError(res.error);
                  setDone(res.data.quarantined ? "quarantined" : "reported");
                });
              }}
            >
              <Dialog.Description className="text-sm text-ink-2">{t("intro")}</Dialog.Description>
              <fieldset className="space-y-1.5">
                <legend className="sr-only">{t("why")}</legend>
                {REASONS.map((r) => (
                  <label key={r} className="flex items-center gap-2.5 text-sm text-ink">
                    <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="size-4 accent-[var(--primary)]" />
                    {t(`reasons.${r}`)}
                  </label>
                ))}
              </fieldset>
              <div>
                <label htmlFor="report-details" className="block text-sm font-medium text-ink">{t("details")}</label>
                <textarea id="report-details" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary-border" />
              </div>
              {error && <p className="text-[13px] text-error" role="alert">{error}</p>}
              <Button type="submit" disabled={!reason || pending} className="w-full">
                {t("send")}
              </Button>
            </form>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
