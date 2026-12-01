"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, Check, CloudUpload, Hand, ImagePlus, Info, Link2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { kinds, licenseKey, type KindKey } from "@/lib/labels";
import { useLabels } from "@/i18n/labels";
import type { BuildMethod, LicenseType } from "@/lib/types";
import { kindIcon } from "@/components/platform-icon";
import { Button, ProductGlyph } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const steps = ["info", "files", "licence", "review"] as const;

type Draft = {
  kind?: KindKey;
  name: string;
  short: string;
  description: string;
  source: "upload" | "link";
  url: string;
  version: string;
  notes: string;
  license?: LicenseType;
  built?: BuildMethod;
  owns: boolean;
};
const empty: Draft = { name: "", short: "", description: "", source: "upload", url: "", version: "1.0.0", notes: "", owns: false };
const KEY = "obh:publish-draft";

const field = "w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted focus:border-primary-border focus:shadow-[0_0_0_4px_var(--primary-soft)]";
const label = "block text-sm font-medium text-ink";

export function PublishWizard() {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(empty);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const t = useTranslations("publish");
  const L = useLabels();

  // Restore the draft once (browser storage; the real draft table arrives in Phase 2).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // Restoring after mount (not during render) keeps server and client HTML identical.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setD({ ...empty, ...JSON.parse(raw) });
    } catch {
      /* storage blocked */
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(d));
        setSavedAt(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
      } catch {
        /* storage blocked */
      }
    }, 600);
    return () => clearTimeout(t);
  }, [d]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const canNext = [Boolean(d.kind && d.name.trim() && d.short.trim()), Boolean(d.source === "upload" || d.url.trim()), Boolean(d.license && d.built && d.owns), false][step];
  const kind = kinds.find((k) => k.key === d.kind);

  return (
    <div className="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      {/* Stepper */}
      <ol className="flex gap-2 lg:flex-col lg:gap-1" aria-label={t("steps")}>
        {steps.map((s, i) => {
          const state = i < step ? "done" : i === step ? "current" : "todo";
          return (
            <li key={s} className="flex-1 lg:flex-none">
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                disabled={i > step}
                aria-current={state === "current" ? "step" : undefined}
                className={cn("flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm transition-colors", state === "current" ? "bg-nav-active text-ink" : state === "done" ? "text-ink-2 hover:bg-hover" : "text-ink-muted")}
              >
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold tabular", state === "done" ? "border-emerald bg-emerald text-bg" : state === "current" ? "border-primary bg-primary text-on-accent" : "border-line-strong")}>
                  {state === "done" ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : i + 1}
                </span>
                <span className="hidden sm:inline">{t(`step.${s}`)}</span>
              </button>
            </li>
          );
        })}
        <li className="mt-4 hidden text-xs text-ink-muted lg:block" aria-live="polite">
          {savedAt ? t("draftSaved", { time: savedAt }) : t("draftAuto")}
        </li>
      </ol>

      <div className="min-w-0">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="space-y-7">
            {step === 0 && (
              <>
                <fieldset>
                  <legend className={label}>{t("what")}</legend>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {kinds.map((k) => {
                      const Icon = kindIcon[k.key];
                      const on = d.kind === k.key;
                      return (
                        <button key={k.key} type="button" aria-pressed={on} onClick={() => set("kind", k.key)} className={cn("flex flex-col items-start gap-3 rounded-lg border p-3.5 text-left transition-[border-color,background-color,box-shadow]", on ? "border-primary-border bg-primary-subtle shadow-[0_0_0_3px_var(--primary-soft)]" : "border-line bg-surface hover:border-line-strong")}>
                          <Icon className={cn("size-5", on ? "text-primary-text" : "text-ink-2")} aria-hidden />
                          <span className="text-sm font-medium leading-tight text-ink">{L.kind[k.key].label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className={label}>
                      {t("name")}
                    </label>
                    <input id="name" value={d.name} onChange={(e) => set("name", e.target.value)} className={cn(field, "mt-2")} placeholder={t("namePlaceholder")} maxLength={60} />
                  </div>
                  <div>
                    <label htmlFor="short" className={label}>
                      {t("short")}
                    </label>
                    <input id="short" value={d.short} onChange={(e) => set("short", e.target.value)} className={cn(field, "mt-2")} placeholder={t("shortPlaceholder")} maxLength={160} />
                    <p className="mt-1 text-right text-xs text-ink-muted tabular">{d.short.length}/160</p>
                  </div>
                </div>
                <div>
                  <label htmlFor="desc" className={label}>
                    {t("full")}
                  </label>
                  <textarea id="desc" rows={5} value={d.description} onChange={(e) => set("description", e.target.value)} className={cn(field, "mt-2 resize-y")} placeholder={t("fullPlaceholder")} />
                </div>
                <div>
                  <p className={label}>{t("media")}</p>
                  <div className="mt-2 grid place-items-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface-muted px-6 py-8 text-center">
                    <ImagePlus className="size-6 text-ink-muted" aria-hidden />
                    <p className="text-sm text-ink-2">{t("mediaHint")}</p>
                    <p className="text-xs text-ink-muted">{t("mediaLater")}</p>
                  </div>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <fieldset>
                  <legend className={label}>{t("how")}</legend>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {[
                      { k: "upload" as const, icon: CloudUpload, t: t("hostTitle"), b: t("hostBody") },
                      { k: "link" as const, icon: Link2, t: t("linkTitle"), b: t("linkBody") },
                    ].map((o) => (
                      <button key={o.k} type="button" aria-pressed={d.source === o.k} onClick={() => set("source", o.k)} className={cn("flex gap-3 rounded-lg border p-4 text-left transition-colors", d.source === o.k ? "border-primary-border bg-primary-subtle" : "border-line bg-surface hover:border-line-strong")}>
                        <o.icon className="mt-0.5 size-5 shrink-0 text-primary-text" aria-hidden />
                        <span>
                          <span className="block text-sm font-medium text-ink">{o.t}</span>
                          <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{o.b}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                {d.source === "upload" ? (
                  <div className="rounded-lg border border-dashed border-line-strong bg-surface-muted px-6 py-10 text-center">
                    <CloudUpload className="mx-auto size-7 text-ink-muted" aria-hidden />
                    <p className="mt-2 text-sm text-ink">{t("drop")}</p>
                    <p className="mt-1 text-xs text-ink-muted">{t("allowedFor", { kind: kind ? L.kind[kind.key].label : t("thisType"), list: kind ? t(`allowed.${kind.key}`) : t("chooseType") })}</p>
                    <p className="mx-auto mt-3 max-w-sm text-xs text-ink-muted">{t("uploadLater")}</p>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="url" className={label}>
                      {t("link")}
                    </label>
                    <input id="url" type="url" value={d.url} onChange={(e) => set("url", e.target.value)} className={cn(field, "mt-2")} placeholder="https://github.com/you/project/releases" />
                    <p className="mt-1 text-[13px] text-ink-muted">{t("linkNote")}</p>
                  </div>
                )}
                <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
                  <div>
                    <label htmlFor="version" className={label}>
                      {t("version")}
                    </label>
                    <input id="version" value={d.version} onChange={(e) => set("version", e.target.value)} className={cn(field, "mt-2 font-mono")} />
                  </div>
                  <div>
                    <label htmlFor="notes" className={label}>
                      {t("notes")}
                    </label>
                    <input id="notes" value={d.notes} onChange={(e) => set("notes", e.target.value)} className={cn(field, "mt-2")} placeholder={t("notesPlaceholder")} />
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <fieldset>
                  <legend className={label}>{t("licence")}</legend>
                  <p className="mt-1 text-[13px] text-ink-muted">{t("licenceHint")}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(["MIT", "Apache-2.0", "GPL-3.0", "freeware_personal", "freeware_commercial", "custom"] as LicenseType[]).map((l) => (
                      <button key={l} type="button" aria-pressed={d.license === l} onClick={() => set("license", l)} className={cn("rounded-lg border p-3.5 text-left transition-colors", d.license === l ? "border-primary-border bg-primary-subtle" : "border-line bg-surface hover:border-line-strong")}>
                        <span className="block text-sm font-medium text-ink">{L.license[licenseKey(l)].name}</span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{L.license[licenseKey(l)].plain}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className={label}>{t("built")}</legend>
                  <p className="mt-1 text-[13px] text-ink-muted">{t("builtHint")}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {[
                      { k: "hand_coded" as const, icon: Hand, t: L.build.hand_coded },
                      { k: "ai_assisted" as const, icon: Sparkles, t: L.build.ai_assisted },
                      { k: "mostly_ai" as const, icon: Bot, t: L.build.mostly_ai },
                    ].map((o) => (
                      <button key={o.k} type="button" aria-pressed={d.built === o.k} onClick={() => set("built", o.k)} className={cn("flex items-center gap-2.5 rounded-lg border p-3.5 text-sm font-medium transition-colors", d.built === o.k ? "border-secondary-border bg-secondary-subtle text-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong")}>
                        <o.icon className="size-4 text-violet" aria-hidden /> {o.t}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-start gap-3 rounded-lg border border-line bg-surface p-4 text-sm text-ink">
                  <input type="checkbox" checked={d.owns} onChange={(e) => set("owns", e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
                  <span>{t("owns")}</span>
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <p className="text-sm text-ink-2">{t("previewIntro")}</p>
                <div className="rounded-xl elev-2 p-6">
                  <div className="flex items-start gap-4">
                    <ProductGlyph glyph={(d.name || "??").slice(0, 2).toUpperCase()} hue={214} size={64} />
                    <div className="min-w-0">
                      <p className="font-display text-2xl font-semibold text-ink">{d.name || t("untitled")}</p>
                      <p className="mt-1 text-ink-2">{d.short || t("noDescription")}</p>
                      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span>{kind ? L.kind[kind.key].label : ""}</span>
                        <span>v{d.version}</span>
                        <span>{d.license ? L.license[licenseKey(d.license)].name : t("noLicence")}</span>
                        <span>{d.source === "upload" ? t("hosted") : t("external")}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 rounded-lg bg-info-bg p-4 text-sm leading-relaxed text-info">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>{t("submitNote")}</p>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-5">
          <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            {t("back")}
          </Button>
          {step < 3 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
              {t("continueTo", { step: t(`step.${steps[step + 1]}`).toLowerCase() })}
            </Button>
          ) : (
            <Button type="button" disabled>
              {t("submit")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
