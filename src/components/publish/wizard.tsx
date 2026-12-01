"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, Check, CloudUpload, Hand, ImagePlus, Info, Link2, Sparkles } from "lucide-react";
import { kinds, licenseLabel, type KindKey } from "@/lib/labels";
import type { BuildMethod, LicenseType } from "@/lib/types";
import { kindIcon } from "@/components/platform-icon";
import { Button, ProductGlyph } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const steps = ["Info", "Files", "Licence", "Review"] as const;

/** Allowed uploads per kind — mirrors the server allowlist planned in MASTER_PROMPT §8. */
const allowed: Record<KindKey, string> = {
  desktop: ".exe .msi .zip (Windows), .dmg .pkg (macOS), .AppImage .deb .rpm .tar.gz (Linux)",
  mobile: ".apk only (Android). iOS apps are link-only: App Store or TestFlight.",
  web: "A live URL, plus an optional .zip of the source",
  templates: ".zip .tar.gz .md .json .pdf",
  ai: ".zip .tar.gz .md .json .pdf, or an installer if it is a desktop app",
  extensions: ".zip .crx, or a store link",
  scripts: ".zip .tar.gz .md .json",
};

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
      <ol className="flex gap-2 lg:flex-col lg:gap-1" aria-label="Steps">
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
                <span className="hidden sm:inline">{s}</span>
              </button>
            </li>
          );
        })}
        <li className="mt-4 hidden text-xs text-ink-muted lg:block" aria-live="polite">
          {savedAt ? `Draft saved in this browser at ${savedAt}` : "Draft saves automatically"}
        </li>
      </ol>

      <div className="min-w-0">
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="space-y-7">
            {step === 0 && (
              <>
                <fieldset>
                  <legend className={label}>What are you publishing?</legend>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {kinds.map((k) => {
                      const Icon = kindIcon[k.key];
                      const on = d.kind === k.key;
                      return (
                        <button key={k.key} type="button" aria-pressed={on} onClick={() => set("kind", k.key)} className={cn("flex flex-col items-start gap-3 rounded-lg border p-3.5 text-left transition-[border-color,background-color,box-shadow]", on ? "border-primary-border bg-primary-subtle shadow-[0_0_0_3px_var(--primary-soft)]" : "border-line bg-surface hover:border-line-strong")}>
                          <Icon className={cn("size-5", on ? "text-primary-text" : "text-ink-2")} aria-hidden />
                          <span className="text-sm font-medium leading-tight text-ink">{k.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="name" className={label}>
                      Name
                    </label>
                    <input id="name" value={d.name} onChange={(e) => set("name", e.target.value)} className={cn(field, "mt-2")} placeholder="e.g. Dukaan Ledger" maxLength={60} />
                  </div>
                  <div>
                    <label htmlFor="short" className={label}>
                      One-line description
                    </label>
                    <input id="short" value={d.short} onChange={(e) => set("short", e.target.value)} className={cn(field, "mt-2")} placeholder="What it does, in one sentence" maxLength={160} />
                    <p className="mt-1 text-right text-xs text-ink-muted tabular">{d.short.length}/160</p>
                  </div>
                </div>
                <div>
                  <label htmlFor="desc" className={label}>
                    Full description
                  </label>
                  <textarea id="desc" rows={5} value={d.description} onChange={(e) => set("description", e.target.value)} className={cn(field, "mt-2 resize-y")} placeholder="Who it’s for, what it does, what makes it different. Markdown is supported." />
                </div>
                <div>
                  <p className={label}>Logo and screenshots</p>
                  <div className="mt-2 grid place-items-center gap-2 rounded-lg border border-dashed border-line-strong bg-surface-muted px-6 py-8 text-center">
                    <ImagePlus className="size-6 text-ink-muted" aria-hidden />
                    <p className="text-sm text-ink-2">2 to 8 screenshots, PNG, JPG or WebP, up to 10 MB each</p>
                    <p className="text-xs text-ink-muted">Image uploads switch on with storage in Phase 3. Images are re-encoded and stripped of metadata.</p>
                  </div>
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <fieldset>
                  <legend className={label}>How will people get it?</legend>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {[
                      { k: "upload" as const, icon: CloudUpload, t: "Host it on OpenBuild Hub", b: "We scan the file and show the results on your page." },
                      { k: "link" as const, icon: Link2, t: "Link to where it lives", b: "GitHub Releases, Google Play, Microsoft Store, a store or your own site." },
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
                    <p className="mt-2 text-sm text-ink">Drop your file here</p>
                    <p className="mt-1 text-xs text-ink-muted">Allowed for {kind?.label ?? "this type"}: {kind ? allowed[kind.key] : "choose a type in step 1"}. Max 500 MB.</p>
                    <p className="mx-auto mt-3 max-w-sm text-xs text-ink-muted">File uploads open with the scanning pipeline in Phase 3. You can still prepare the rest now.</p>
                  </div>
                ) : (
                  <div>
                    <label htmlFor="url" className={label}>
                      Download or store link
                    </label>
                    <input id="url" type="url" value={d.url} onChange={(e) => set("url", e.target.value)} className={cn(field, "mt-2")} placeholder="https://github.com/you/project/releases" />
                    <p className="mt-1 text-[13px] text-ink-muted">Shown as “External download”. We don’t scan files we don’t host.</p>
                  </div>
                )}
                <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
                  <div>
                    <label htmlFor="version" className={label}>
                      Version
                    </label>
                    <input id="version" value={d.version} onChange={(e) => set("version", e.target.value)} className={cn(field, "mt-2 font-mono")} />
                  </div>
                  <div>
                    <label htmlFor="notes" className={label}>
                      What’s in this release?
                    </label>
                    <input id="notes" value={d.notes} onChange={(e) => set("notes", e.target.value)} className={cn(field, "mt-2")} placeholder="First release" />
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <fieldset>
                  <legend className={label}>Licence</legend>
                  <p className="mt-1 text-[13px] text-ink-muted">Free to download doesn’t mean free to resell. Pick what people may do with it.</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {(Object.keys(licenseLabel) as LicenseType[]).map((l) => (
                      <button key={l} type="button" aria-pressed={d.license === l} onClick={() => set("license", l)} className={cn("rounded-lg border p-3.5 text-left transition-colors", d.license === l ? "border-primary-border bg-primary-subtle" : "border-line bg-surface hover:border-line-strong")}>
                        <span className="block text-sm font-medium text-ink">{licenseLabel[l].name}</span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{licenseLabel[l].plain}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className={label}>How was it built?</legend>
                  <p className="mt-1 text-[13px] text-ink-muted">Shown on your page. Being open about AI help builds trust.</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {[
                      { k: "hand_coded" as const, icon: Hand, t: "Hand-coded" },
                      { k: "ai_assisted" as const, icon: Sparkles, t: "AI-assisted" },
                      { k: "mostly_ai" as const, icon: Bot, t: "Mostly AI-built" },
                    ].map((o) => (
                      <button key={o.k} type="button" aria-pressed={d.built === o.k} onClick={() => set("built", o.k)} className={cn("flex items-center gap-2.5 rounded-lg border p-3.5 text-sm font-medium transition-colors", d.built === o.k ? "border-secondary-border bg-secondary-subtle text-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong")}>
                        <o.icon className="size-4 text-violet" aria-hidden /> {o.t}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-start gap-3 rounded-lg border border-line bg-surface p-4 text-sm text-ink">
                  <input type="checkbox" checked={d.owns} onChange={(e) => set("owns", e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
                  <span>I own this or have the right to publish it. It is not cracked, modded or pirated.</span>
                </label>
              </>
            )}

            {step === 3 && (
              <>
                <p className="text-sm text-ink-2">This is how your page header will look.</p>
                <div className="rounded-xl elev-2 p-6">
                  <div className="flex items-start gap-4">
                    <ProductGlyph glyph={(d.name || "??").slice(0, 2).toUpperCase()} hue={214} size={64} />
                    <div className="min-w-0">
                      <p className="font-display text-2xl font-semibold text-ink">{d.name || "Untitled"}</p>
                      <p className="mt-1 text-ink-2">{d.short || "No description yet"}</p>
                      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span>{kind?.label}</span>
                        <span>v{d.version}</span>
                        <span>{d.license ? licenseLabel[d.license].name : "No licence"}</span>
                        <span>{d.source === "upload" ? "Hosted and scanned" : "External download"}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 rounded-lg bg-info-bg p-4 text-sm leading-relaxed text-info">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>Submitting needs an account and the database (Phases 1–2). Your draft stays saved in this browser until then. After you submit, new makers’ work is reviewed by a moderator before it goes public.</p>
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="mt-10 flex items-center justify-between border-t border-line pt-5">
          <Button type="button" variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </Button>
          {step < 3 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canNext}>
              Continue to {steps[step + 1].toLowerCase()}
            </Button>
          ) : (
            <Button type="button" disabled>
              Submit for review
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
