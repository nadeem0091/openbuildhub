"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Info, Plus, X } from "lucide-react";
import type { IdeaStatus, Platform } from "@/lib/types";
import { useTranslations } from "next-intl";
import { useLabels } from "@/i18n/labels";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { postIdeaAction, similarIdeasAction, type IdeaInput, type Similar } from "@/features/ideas/actions";

type Title = { slug: string; title: string; votes: number; status: IdeaStatus };

// Offline sample data only: trigram similarity in the browser. With the database, Postgres pg_trgm does this.
function trigrams(s: string) {
  const t = `  ${s.toLowerCase().replace(/[^a-z0-9؀-ۿ ]/g, " ").replace(/\s+/g, " ")} `;
  const set = new Set<string>();
  for (let i = 0; i < t.length - 2; i++) set.add(t.slice(i, i + 3));
  return set;
}
function similarity(a: string, b: string) {
  const A = trigrams(a);
  const B = trigrams(b);
  let shared = 0;
  A.forEach((g) => B.has(g) && shared++);
  return shared / (A.size + B.size - shared || 1);
}

const platforms: Platform[] = ["windows", "macos", "linux", "android", "ios", "web"];

const field = "w-full rounded-md border border-line bg-surface px-3.5 py-2.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-ink-muted focus:border-primary-border focus:shadow-[0_0_0_4px_var(--primary-soft)]";
const label = "block text-sm font-medium text-ink";
const hint = "mt-1 text-[13px] text-ink-muted";

/**
 * existing: sample ideas for the offline preview (empty when the database is connected).
 * signedIn: posting needs an account; signed-out visitors get a sign-in link.
 */
export function IdeaForm({ existing, initialTitle = "", signedIn = false }: { existing: Title[]; initialTitle?: string; signedIn?: boolean }) {
  const [title, setTitle] = useState(initialTitle);
  const [chosen, setChosen] = useState<Platform[]>([]);
  const [musts, setMusts] = useState<string[]>([""]);
  const [problem, setProblem] = useState("");
  const [wants, setWants] = useState("");
  const [audience, setAudience] = useState("");
  const [help, setHelp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [remote, setRemote] = useState<Similar[]>([]);
  const [posting, startPost] = useTransition();
  const router = useRouter();
  const t = useTranslations("ideaForm");
  const L = useLabels();
  const offline = existing.length > 0;

  const local = useMemo(() => {
    if (!offline || title.trim().length < 6) return [];
    return existing
      .map((e) => ({ ...e, score: similarity(title, e.title) }))
      .filter((e) => e.score > 0.16)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [title, existing, offline]);

  // ask the database (pg_trgm) after the person stops typing
  useEffect(() => {
    if (offline) return;
    const q = title.trim();
    const timer = setTimeout(async () => setRemote(q.length < 6 ? [] : await similarIdeasAction(q)), 400);
    return () => clearTimeout(timer);
  }, [title, offline]);
  const similar = offline ? local : remote.slice(0, 3);

  const submit = () =>
    startPost(async () => {
      setError(null);
      const res = await postIdeaAction({ title, problem, wants, mustHave: musts, platforms: chosen as IdeaInput["platforms"], audience, wantsToHelp: help });
      if (!res.ok) {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      router.push(`/ideas/${res.data.slug}`);
    });
  const fieldError = (k: string) => (fieldErrors[k] ? <p className="mt-1 text-[13px] text-error">{fieldErrors[k]}</p> : null);

  return (
    <form
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]"
      onSubmit={(e) => {
        e.preventDefault();
        if (signedIn) submit();
      }}
    >
      <div className="space-y-7">
        <div>
          <label htmlFor="title" className={label}>
            {t("name")}
          </label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder={t("namePlaceholder")} className={cn(field, "mt-2 font-display text-lg")} aria-invalid={fieldErrors.title ? true : undefined} />
          {fieldError("title")}
          <AnimatePresence>
            {similar.length > 0 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden" aria-live="polite">
                <div className="mt-3 rounded-lg border border-[color-mix(in_oklab,var(--accent-copper)_35%,var(--border))] bg-warning-bg p-4">
                  <p className="text-sm font-medium text-ink">{t("similar")}</p>
                  <ul className="mt-3 space-y-2">
                    {similar.map((s) => (
                      <li key={s.slug}>
                        <Link href={`/ideas/${s.slug}`} className="flex items-center gap-3 rounded-md bg-surface px-3 py-2 text-sm transition-colors hover:bg-hover">
                          <span className="inline-flex w-12 items-center gap-0.5 text-copper tabular">
                            <ArrowUp className="size-3.5" aria-hidden />
                            {s.votes}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-ink">{s.title}</span>
                          <span className="text-xs text-ink-muted">{L.status[s.status as IdeaStatus]}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div>
          <label htmlFor="problem" className={label}>
            {t("problem")}
          </label>
          <p className={hint}>{t("problemHint")}</p>
          <textarea id="problem" rows={4} maxLength={2000} value={problem} onChange={(e) => setProblem(e.target.value)} className={cn(field, "mt-2 resize-y")} placeholder={t("problemPlaceholder")} aria-invalid={fieldErrors.problem ? true : undefined} />
          {fieldError("problem")}
        </div>

        <div>
          <label htmlFor="wants" className={label}>
            {t("wants")}
          </label>
          <textarea id="wants" rows={3} maxLength={2000} value={wants} onChange={(e) => setWants(e.target.value)} className={cn(field, "mt-2 resize-y")} placeholder={t("wantsPlaceholder")} />
        </div>

        <fieldset>
          <legend className={label}>{t("musts")}</legend>
          <p className={hint}>{t("mustsHint")}</p>
          <ul className="mt-2 space-y-2">
            {musts.map((m, i) => (
              <li key={i} className="flex gap-2">
                <input
                  value={m}
                  aria-label={t("mustLabel", { n: i + 1 })}
                  onChange={(e) => setMusts(musts.map((x, j) => (j === i ? e.target.value : x)))}
                  className={field}
                  placeholder={i === 0 ? t("mustFirst") : t("mustMore")}
                />
                {musts.length > 1 && (
                  <button type="button" onClick={() => setMusts(musts.filter((_, j) => j !== i))} className="grid size-11 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-hover hover:text-ink" aria-label={t("removeMust", { n: i + 1 })}>
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {fieldError("mustHave")}
          {musts.length < 8 && (
            <button type="button" onClick={() => setMusts([...musts, ""])} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary-text hover:underline">
              <Plus className="size-4" aria-hidden /> {t("addMust")}
            </button>
          )}
        </fieldset>

        <fieldset>
          <legend className={label}>{t("where")}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {platforms.map((p) => {
              const on = chosen.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setChosen(on ? chosen.filter((x) => x !== p) : [...chosen, p])}
                  className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors", on ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2 hover:border-line-strong")}
                >
                  {L.platform[p]}
                </button>
              );
            })}
            <button type="button" aria-pressed={chosen.length === 0} onClick={() => setChosen([])} className={cn("rounded-full border px-3.5 py-1.5 text-sm", chosen.length === 0 ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2")}>
              {t("any")}
            </button>
          </div>
        </fieldset>

        <div>
          <label htmlFor="audience" className={label}>
            {t("audience")}
          </label>
          <input id="audience" maxLength={200} value={audience} onChange={(e) => setAudience(e.target.value)} className={cn(field, "mt-2")} placeholder={t("audiencePlaceholder")} />
        </div>

        <label className="flex items-start gap-3 text-sm text-ink-2">
          <input type="checkbox" checked={help} onChange={(e) => setHelp(e.target.checked)} className="mt-1 size-4 accent-[var(--primary)]" /> {t("help")}
        </label>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl glass-strong p-5">
          <p className="font-medium text-ink">{t("before")}</p>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-2">
            <li>{t("tip1")}</li>
            <li>{t("tip2")}</li>
            <li>{t("tip3")}</li>
          </ul>
          {signedIn ? (
            <Button type="submit" variant="idea" className="mt-5 w-full" disabled={posting}>
              {posting ? t("posting") : t("post")}
            </Button>
          ) : (
            <Link href="/login?next=/ideas/new" className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-[10px] border border-line-strong text-sm font-medium text-ink hover:bg-hover">
              {t("signInToPost")}
            </Link>
          )}
          {error && (
            <p className="mt-3 text-[13px] text-error" role="alert">
              {error}
            </p>
          )}
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-ink-muted">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {t("postNote")}
          </p>
        </div>
      </aside>
    </form>
  );
}
