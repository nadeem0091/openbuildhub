"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bot, Check, CheckCircle2, Clock, CloudUpload, Hand, ImagePlus, Info, Link2, Loader2, Sparkles } from "lucide-react";
import { useTranslations } from "next-intl";
import { kinds, licenseKey, type KindKey } from "@/lib/labels";
import { useLabels } from "@/i18n/labels";
import type { BuildMethod, LicenseType, Platform } from "@/lib/types";
import { kindIcon } from "@/components/platform-icon";
import { Button, ButtonLink, ProductGlyph } from "@/components/ui/primitives";
import { saveDraftAction, submitProductAction } from "@/features/products/actions";
import { detectLinkKind, type DraftInput } from "@/features/products/schema";
import { FileUploader } from "@/features/files/uploader";
import type { MyFile } from "@/features/files/actions";
import { cn } from "@/lib/utils";

const steps = ["info", "files", "licence", "review"] as const;
const PLATFORMS: Platform[] = ["windows", "macos", "linux", "android", "ios", "web", "extension", "source"];
const LICENSES: LicenseType[] = ["MIT", "Apache-2.0", "GPL-3.0", "freeware_personal", "freeware_commercial", "custom"];

type Draft = {
  productId?: string;
  kinds: KindKey[];
  title: string;
  tagline: string;
  description: string;
  category: string;
  tagsText: string;
  platforms: Platform[];
  linkUrl: string;
  version: string;
  notes: string;
  license?: LicenseType;
  build?: BuildMethod;
  openSource: boolean;
  repoUrl: string;
  owns: boolean;
};
const empty: Draft = { kinds: [], title: "", tagline: "", description: "", category: "", tagsText: "", platforms: [], linkUrl: "", version: "1.0.0", notes: "", openSource: false, repoUrl: "", owns: false };
const KEY = "obh:publish-draft";

const field = "w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted focus:border-primary-border focus:shadow-[0_0_0_4px_var(--primary-soft)] aria-[invalid=true]:border-error";
const label = "block text-sm font-medium text-ink";
const toInput = (d: Draft): DraftInput => ({
  productId: d.productId,
  title: d.title,
  tagline: d.tagline,
  description: d.description,
  category: d.category,
  kinds: d.kinds,
  platforms: d.platforms,
  tags: d.tagsText.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 8),
  license: d.license,
  build: d.build,
  openSource: d.openSource,
  repoUrl: d.repoUrl,
  version: d.version,
  notes: d.notes,
  linkUrl: d.linkUrl,
});

export function PublishWizard({ signedIn, scanRequired = true, hostingOn = true, categories, initial }: { signedIn: boolean; scanRequired?: boolean; hostingOn?: boolean; categories: { slug: string; name: string }[]; initial?: DraftInput & { status: string; slug: string } }) {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(() =>
    initial
      ? { ...empty, ...initial, kinds: (initial.kinds ?? []) as KindKey[], platforms: (initial.platforms ?? []) as Platform[], tagsText: (initial.tags ?? []).join(", "), license: initial.license, build: initial.build, openSource: initial.openSource ?? false, repoUrl: initial.repoUrl ?? "", linkUrl: initial.linkUrl ?? "", version: initial.version ?? "1.0.0", notes: initial.notes ?? "", tagline: initial.tagline ?? "", description: initial.description ?? "", category: initial.category ?? "" }
      : empty,
  );
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{ status: string; slug: string } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const dirty = useRef(false);
  const [files, setFiles] = useState<MyFile[]>([]);

  // Autosave, the file uploader and submit can all save at once. Only the first save may
  // create the draft; the others wait for it, so files and submit always use the same draft.
  const productIdRef = useRef<string | undefined>(d.productId);
  const creating = useRef<Promise<unknown> | null>(null);
  const saveDraft = async (draft: Draft) => {
    if (!productIdRef.current && creating.current) await creating.current;
    const pending = saveDraftAction(toInput({ ...draft, productId: productIdRef.current }));
    if (!productIdRef.current) creating.current = pending;
    const res = await pending;
    if (res.ok && !productIdRef.current) {
      productIdRef.current = res.data.productId;
      setD((x) => ({ ...x, productId: res.data.productId }));
    }
    return res;
  };

  /** Uploads need a saved draft: save it now if it doesn't exist yet. */
  const ensureProduct = async () => {
    if (productIdRef.current) return productIdRef.current;
    if (d.title.trim().length < 2) return null;
    const res = await saveDraft(d);
    return res.ok ? res.data.productId : null;
  };
  const t = useTranslations("publish");
  const L = useLabels();

  // Signed out: keep the draft in this browser. Signed in: autosave to the account.
  useEffect(() => {
    if (signedIn || initial) return;
    try {
      const raw = localStorage.getItem(KEY);
      // Restoring after mount (not during render) keeps server and client HTML identical.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setD({ ...empty, ...JSON.parse(raw), productId: undefined });
    } catch {
      /* storage blocked */
    }
  }, [signedIn, initial]);

  useEffect(() => {
    if (!dirty.current) return;
    const timer = setTimeout(async () => {
      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      if (!signedIn) {
        try {
          localStorage.setItem(KEY, JSON.stringify(d));
          setSavedAt(time);
        } catch {
          /* storage blocked */
        }
        return;
      }
      if (d.title.trim().length < 2) return;
      const res = await saveDraft(d);
      if (res.ok) {
        setSaveError(null);
        setFieldErrors({});
        setSavedAt(time);
      } else {
        setSaveError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [d, signedIn]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    dirty.current = true;
    setD((x) => ({ ...x, [k]: v }));
  };
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const canNext = [
    Boolean(d.kinds.length && d.title.trim().length >= 2 && d.tagline.trim().length >= 10 && d.category),
    /^https:\/\/\S+$/.test(d.linkUrl.trim()) || files.some((f) => f.approval !== "rejected" && !["uploading", "malicious"].includes(f.scanStatus)),
    Boolean(d.license && d.build && d.owns),
    false,
  ][step];
  const kind = kinds.find((k) => k.key === d.kinds[0]);

  const submit = () =>
    startSubmit(async () => {
      setSubmitError(null);
      const saved = await saveDraft(d);
      if (!saved.ok) return setSubmitError(saved.error);
      const res = await submitProductAction(saved.data.productId, d.owns);
      if (!res.ok) return setSubmitError(res.error);
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
      setResult(res.data);
    });

  if (result) {
    const live = result.status === "published";
    return (
      <div className="mx-auto max-w-xl rounded-xl glass-strong lit-border p-8 text-center">
        <span className={cn("mx-auto grid size-14 place-items-center rounded-full", live ? "bg-success-bg text-emerald" : "bg-info-bg text-info")}>
          {live ? <CheckCircle2 className="size-7" aria-hidden /> : <Clock className="size-7" aria-hidden />}
        </span>
        <h2 className="mt-4 font-display text-2xl font-semibold text-ink">{live ? t("resultPublished") : t("resultReview")}</h2>
        <p className="mt-2 text-sm text-ink-2">{live ? t("resultPublishedBody") : t("resultReviewBody")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {live && <ButtonLink href={`/products/${result.slug}`}>{t("viewPage")}</ButtonLink>}
          <ButtonLink href="/dashboard" variant="secondary">
            {t("yourSoftware")}
          </ButtonLink>
        </div>
      </div>
    );
  }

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
          {saveError ? <span className="text-error">{saveError}</span> : savedAt ? t(signedIn ? "draftSavedAccount" : "draftSaved", { time: savedAt }) : t("draftAuto")}
        </li>
      </ol>

      <div className="min-w-0">
        {!signedIn && (
          <p className="mb-6 flex flex-wrap items-center gap-2 rounded-md bg-info-bg px-4 py-3 text-sm text-info">
            <Info className="size-4 shrink-0" aria-hidden /> {t("signInBanner")}
            <Link href="/login?next=/publish" className="font-medium underline underline-offset-4">
              {t("signInLink")}
            </Link>
          </p>
        )}
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.22 }} className="space-y-7">
            {step === 0 && (
              <>
                <fieldset>
                  <legend className={label}>{t("what")}</legend>
                  <p className="mt-1 text-[13px] text-ink-muted">{t("whatHint")}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {kinds.map((k) => {
                      const Icon = kindIcon[k.key];
                      const on = d.kinds.includes(k.key);
                      return (
                        <button key={k.key} type="button" aria-pressed={on} onClick={() => set("kinds", toggle(d.kinds, k.key).slice(0, 3))} className={cn("flex flex-col items-start gap-3 rounded-lg border p-3.5 text-left transition-[border-color,background-color,box-shadow]", on ? "border-primary-border bg-primary-subtle shadow-[0_0_0_3px_var(--primary-soft)]" : "border-line bg-surface hover:border-line-strong")}>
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
                    <input id="name" value={d.title} onChange={(e) => set("title", e.target.value)} className={cn(field, "mt-2")} placeholder={t("namePlaceholder")} maxLength={60} aria-invalid={fieldErrors.title ? true : undefined} />
                    {fieldErrors.title && <p className="mt-1 text-[13px] text-error">{fieldErrors.title}</p>}
                  </div>
                  <div>
                    <label htmlFor="category" className={label}>
                      {t("category")}
                    </label>
                    <select id="category" value={d.category} onChange={(e) => set("category", e.target.value)} className={cn(field, "mt-2")}>
                      <option value="">{t("categoryPick")}</option>
                      {categories.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {(L.category as Record<string, string>)[c.slug] ?? c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="short" className={label}>
                    {t("short")}
                  </label>
                  <input id="short" value={d.tagline} onChange={(e) => set("tagline", e.target.value)} className={cn(field, "mt-2")} placeholder={t("shortPlaceholder")} maxLength={160} />
                  <p className="mt-1 text-right text-xs text-ink-muted tabular">{d.tagline.length}/160</p>
                </div>
                <div>
                  <label htmlFor="desc" className={label}>
                    {t("full")}
                  </label>
                  <textarea id="desc" rows={5} value={d.description} onChange={(e) => set("description", e.target.value)} className={cn(field, "mt-2 resize-y")} placeholder={t("fullPlaceholder")} maxLength={8000} />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="tags" className={label}>
                      {t("tags")}
                    </label>
                    <p className="mt-1 text-[13px] text-ink-muted">{t("tagsHint")}</p>
                    <input id="tags" value={d.tagsText} onChange={(e) => set("tagsText", e.target.value)} className={cn(field, "mt-2")} placeholder={t("tagsPlaceholder")} />
                  </div>
                  <fieldset>
                    <legend className={label}>{t("platforms")}</legend>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {PLATFORMS.map((p) => {
                        const on = d.platforms.includes(p);
                        return (
                          <button key={p} type="button" aria-pressed={on} onClick={() => set("platforms", toggle(d.platforms, p))} className={cn("rounded-full border px-3 py-1 text-[13px] transition-colors", on ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2 hover:border-line-strong")}>
                            {L.platform[p]}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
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
                  <p className="mt-1 text-[13px] text-ink-muted">{t("hostOrLink")}</p>
                  <div className="mt-3">
                    {!hostingOn ? (
                      <div className="flex gap-3 rounded-lg border border-dashed border-line bg-surface-muted p-4 opacity-80">
                        <CloudUpload className="mt-0.5 size-5 shrink-0 text-ink-muted" aria-hidden />
                        <span className="text-[13px] leading-snug text-ink-2">{t("hostingOff")}</span>
                      </div>
                    ) : signedIn ? (
                      <FileUploader scanRequired={scanRequired} kinds={d.kinds} ensureProduct={ensureProduct} onChange={setFiles} />
                    ) : (
                      <div className="flex gap-3 rounded-lg border border-dashed border-line bg-surface-muted p-4 opacity-70">
                        <CloudUpload className="mt-0.5 size-5 shrink-0 text-ink-muted" aria-hidden />
                        <span className="text-[13px] leading-snug text-ink-2">{t("signInBanner")}</span>
                      </div>
                    )}
                  </div>
                </fieldset>
                <p className="flex items-center gap-2 text-sm font-medium text-ink-2">
                  <Link2 className="size-4 text-primary-text" aria-hidden /> {t("orLink")}
                </p>
                <div>
                  <label htmlFor="url" className={label}>
                    {t("link")}
                  </label>
                  <input id="url" type="url" inputMode="url" value={d.linkUrl} onChange={(e) => set("linkUrl", e.target.value)} className={cn(field, "mt-2")} placeholder="https://github.com/you/project/releases" aria-invalid={fieldErrors.linkUrl ? true : undefined} />
                  <p className="mt-1 text-[13px] text-ink-muted">
                    {/^https:\/\/\S+$/.test(d.linkUrl.trim()) ? t("linkDetected", { kind: L.linkKind[detectLinkKind(d.linkUrl)] }) : t("linkNote")}
                  </p>
                  {fieldErrors.linkUrl && <p className="mt-1 text-[13px] text-error">{fieldErrors.linkUrl}</p>}
                </div>
                <div className="grid gap-5 sm:grid-cols-[160px_1fr]">
                  <div>
                    <label htmlFor="version" className={label}>
                      {t("version")}
                    </label>
                    <input id="version" value={d.version} onChange={(e) => set("version", e.target.value)} className={cn(field, "mt-2 font-mono")} aria-invalid={fieldErrors.version ? true : undefined} />
                    {fieldErrors.version && <p className="mt-1 text-[13px] text-error">{fieldErrors.version}</p>}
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
                    {LICENSES.map((l) => (
                      <button key={l} type="button" aria-pressed={d.license === l} onClick={() => set("license", l)} className={cn("rounded-lg border p-3.5 text-left transition-colors", d.license === l ? "border-primary-border bg-primary-subtle" : "border-line bg-surface hover:border-line-strong")}>
                        <span className="block text-sm font-medium text-ink">{L.license[licenseKey(l)].name}</span>
                        <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">{L.license[licenseKey(l)].plain}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
                <div className="grid gap-5 sm:grid-cols-[auto_1fr] sm:items-end">
                  <label className="flex items-center gap-3 text-sm text-ink">
                    <input type="checkbox" checked={d.openSource} onChange={(e) => set("openSource", e.target.checked)} className="size-4 accent-[var(--primary)]" /> {t("openSource")}
                  </label>
                  {d.openSource && (
                    <div>
                      <label htmlFor="repo" className={label}>
                        {t("repo")}
                      </label>
                      <input id="repo" type="url" value={d.repoUrl} onChange={(e) => set("repoUrl", e.target.value)} className={cn(field, "mt-2")} placeholder="https://github.com/you/project" />
                    </div>
                  )}
                </div>
                <fieldset>
                  <legend className={label}>{t("built")}</legend>
                  <p className="mt-1 text-[13px] text-ink-muted">{t("builtHint")}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {[
                      { k: "hand_coded" as const, icon: Hand },
                      { k: "ai_assisted" as const, icon: Sparkles },
                      { k: "mostly_ai" as const, icon: Bot },
                    ].map((o) => (
                      <button key={o.k} type="button" aria-pressed={d.build === o.k} onClick={() => set("build", o.k)} className={cn("flex items-center gap-2.5 rounded-lg border p-3.5 text-sm font-medium transition-colors", d.build === o.k ? "border-secondary-border bg-secondary-subtle text-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong")}>
                        <o.icon className="size-4 text-violet" aria-hidden /> {L.build[o.k]}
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
                    <ProductGlyph glyph={(d.title || "??").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "??"} hue={214} size={64} />
                    <div className="min-w-0">
                      <p className="font-display text-2xl font-semibold text-ink">{d.title || t("untitled")}</p>
                      <p className="mt-1 text-ink-2">{d.tagline || t("noDescription")}</p>
                      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span>{kind ? L.kind[kind.key].label : ""}</span>
                        <span>v{d.version}</span>
                        <span>{d.license ? L.license[licenseKey(d.license)].name : t("noLicence")}</span>
                        <span>{files.some((f) => f.approval !== "rejected") ? t("hostedHere") : d.linkUrl ? L.linkKind[detectLinkKind(d.linkUrl)] : t("external")}</span>
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex gap-3 rounded-lg bg-info-bg p-4 text-sm leading-relaxed text-info">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <p>{signedIn ? t("submitNoteLive") : t("submitNoteSignIn")}</p>
                </div>
                {submitError && (
                  <p role="alert" className="rounded-md bg-error-bg px-4 py-3 text-sm text-error">
                    {submitError}
                  </p>
                )}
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
            <Button type="button" onClick={submit} disabled={!signedIn || submitting} aria-busy={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {t("submit")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
