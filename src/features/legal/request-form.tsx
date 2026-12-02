"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { sendLegalRequestAction } from "./actions";

const field = "mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-primary-border focus:shadow-[0_0_0_4px_var(--primary-soft)]";
const label = "block text-sm font-medium text-ink";
type Kind = "copyright" | "privacy" | "other";

export function LegalRequestForm() {
  const t = useTranslations("legal.copyright");
  const [d, setD] = useState({ kind: "copyright" as Kind, name: "", email: "", organisation: "", work: "", url: "", statement: false });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof typeof d>(k: K, v: (typeof d)[K]) => setD((x) => ({ ...x, [k]: v }));

  if (sent) return <p className="rounded-lg bg-success-bg p-4 text-sm text-ink" role="status">{t("sent")}</p>;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const res = await sendLegalRequestAction({ ...d, statement: d.statement as true });
          if (!res.ok) return setError(res.error);
          setSent(true);
        });
      }}
    >
      <fieldset>
        <legend className={label}>{t("kind")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(["copyright", "privacy", "other"] as const).map((k) => (
            <label key={k} className={cn("cursor-pointer rounded-full border px-3.5 py-1.5 text-sm", d.kind === k ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2")}>
              <input type="radio" name="kind" value={k} checked={d.kind === k} onChange={() => set("kind", k)} className="sr-only" />
              {t(`kinds.${k}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="lr-name" className={label}>{t("name")}</label>
          <input id="lr-name" required maxLength={120} value={d.name} onChange={(e) => set("name", e.target.value)} className={field} autoComplete="name" />
        </div>
        <div>
          <label htmlFor="lr-email" className={label}>{t("email")}</label>
          <input id="lr-email" type="email" required maxLength={200} value={d.email} onChange={(e) => set("email", e.target.value)} className={field} autoComplete="email" />
        </div>
      </div>
      <div>
        <label htmlFor="lr-org" className={label}>{t("organisation")}</label>
        <input id="lr-org" maxLength={200} value={d.organisation} onChange={(e) => set("organisation", e.target.value)} className={field} autoComplete="organization" />
      </div>
      <div>
        <label htmlFor="lr-work" className={label}>{t("work")}</label>
        <textarea id="lr-work" required rows={4} maxLength={2000} value={d.work} onChange={(e) => set("work", e.target.value)} className={field} />
      </div>
      <div>
        <label htmlFor="lr-url" className={label}>{d.kind === "copyright" ? t("url") : t("urlOptional")}</label>
        <input id="lr-url" type="url" required={d.kind === "copyright"} maxLength={500} value={d.url} onChange={(e) => set("url", e.target.value)} className={field} placeholder="https://" />
      </div>
      <label className="flex items-start gap-3 text-sm text-ink-2">
        <input type="checkbox" required checked={d.statement} onChange={(e) => set("statement", e.target.checked)} className="mt-1 size-4 accent-[var(--primary)]" />
        {t("statement")}
      </label>
      {error && <p className="text-[13px] text-error" role="alert">{error}</p>}
      <Button type="submit" disabled={pending || !d.statement}>{t("send")}</Button>
    </form>
  );
}
