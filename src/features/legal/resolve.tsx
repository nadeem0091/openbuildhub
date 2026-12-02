"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/primitives";
import { resolveLegalRequestAction } from "./admin-actions";

export function ResolveLegalRequest({ id }: { id: string }) {
  const t = useTranslations("admin");
  const router = useRouter();
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (decision: "removed" | "rejected") =>
    start(async () => {
      setError(null);
      const res = await resolveLegalRequestAction(id, decision, note);
      if (!res.ok) return setError(res.error);
      router.refresh();
    });
  return (
    <div className="space-y-2">
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder={t("legalNote")} aria-label={t("legalNote")} className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={pending} onClick={() => run("removed")}>{t("legalDone")}</Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={() => run("rejected")}>{t("legalReject")}</Button>
      </div>
      {error && <p className="text-[13px] text-error" role="alert">{error}</p>}
    </div>
  );
}
