"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Info, Plus, X } from "lucide-react";
import type { IdeaStatus, Platform } from "@/lib/types";
import { platformLabel, statusLabel } from "@/lib/labels";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

type Title = { slug: string; title: string; votes: number; status: IdeaStatus };

// Trigram similarity, same idea as Postgres pg_trgm (which replaces this in Phase 4).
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

export function IdeaForm({ existing, initialTitle = "" }: { existing: Title[]; initialTitle?: string }) {
  const [title, setTitle] = useState(initialTitle);
  const [chosen, setChosen] = useState<Platform[]>([]);
  const [musts, setMusts] = useState<string[]>([""]);

  const similar = useMemo(() => {
    if (title.trim().length < 6) return [];
    return existing
      .map((e) => ({ ...e, score: similarity(title, e.title) }))
      .filter((e) => e.score > 0.16)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }, [title, existing]);

  return (
    <form className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]" onSubmit={(e) => e.preventDefault()}>
      <div className="space-y-7">
        <div>
          <label htmlFor="title" className={label}>
            Give it a short name
          </label>
          <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder="e.g. Token number display for small clinics" className={cn(field, "mt-2 font-display text-lg")} />
          <AnimatePresence>
            {similar.length > 0 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden" aria-live="polite">
                <div className="mt-3 rounded-lg border border-[color-mix(in_oklab,var(--accent-copper)_35%,var(--border))] bg-warning-bg p-4">
                  <p className="text-sm font-medium text-ink">Similar ideas already exist. Upvote one instead of posting a duplicate?</p>
                  <ul className="mt-3 space-y-2">
                    {similar.map((s) => (
                      <li key={s.slug}>
                        <Link href={`/ideas/${s.slug}`} className="flex items-center gap-3 rounded-md bg-surface px-3 py-2 text-sm transition-colors hover:bg-hover">
                          <span className="inline-flex w-12 items-center gap-0.5 text-copper tabular">
                            <ArrowUp className="size-3.5" aria-hidden />
                            {s.votes}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-ink">{s.title}</span>
                          <span className="text-xs text-ink-muted">{statusLabel[s.status]}</span>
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
            What problem do you have?
          </label>
          <p className={hint}>Tell the story. Who struggles, and what goes wrong today?</p>
          <textarea id="problem" rows={4} className={cn(field, "mt-2 resize-y")} placeholder="Patients crowd the doctor’s door asking whose turn it is…" />
        </div>

        <div>
          <label htmlFor="wants" className={label}>
            What should the software do?
          </label>
          <textarea id="wants" rows={3} className={cn(field, "mt-2 resize-y")} placeholder="A screen at reception calls the next number and shows it big on a TV…" />
        </div>

        <fieldset>
          <legend className={label}>Must-have features</legend>
          <p className={hint}>One per line. These become the builder’s milestones.</p>
          <ul className="mt-2 space-y-2">
            {musts.map((m, i) => (
              <li key={i} className="flex gap-2">
                <input
                  value={m}
                  aria-label={`Must-have feature ${i + 1}`}
                  onChange={(e) => setMusts(musts.map((x, j) => (j === i ? e.target.value : x)))}
                  className={field}
                  placeholder={i === 0 ? "Works without internet" : "Another feature"}
                />
                {musts.length > 1 && (
                  <button type="button" onClick={() => setMusts(musts.filter((_, j) => j !== i))} className="grid size-11 shrink-0 place-items-center rounded-md text-ink-muted hover:bg-hover hover:text-ink" aria-label={`Remove feature ${i + 1}`}>
                    <X className="size-4" aria-hidden />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {musts.length < 8 && (
            <button type="button" onClick={() => setMusts([...musts, ""])} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary-text hover:underline">
              <Plus className="size-4" aria-hidden /> Add a feature
            </button>
          )}
        </fieldset>

        <fieldset>
          <legend className={label}>Where should it run?</legend>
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
                  {platformLabel[p]}
                </button>
              );
            })}
            <button type="button" aria-pressed={chosen.length === 0} onClick={() => setChosen([])} className={cn("rounded-full border px-3.5 py-1.5 text-sm", chosen.length === 0 ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2")}>
              Any / not sure
            </button>
          </div>
        </fieldset>

        <div>
          <label htmlFor="audience" className={label}>
            Who will use it?
          </label>
          <input id="audience" className={cn(field, "mt-2")} placeholder="Clinics and small offices" />
        </div>

        <label className="flex items-start gap-3 text-sm text-ink-2">
          <input type="checkbox" className="mt-1 size-4 accent-[var(--primary)]" /> I want to help build or test it
        </label>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
        <div className="rounded-xl glass-strong p-5">
          <p className="font-medium text-ink">Before you post</p>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-2">
            <li>Write it so a friend would understand. No technical words needed.</li>
            <li>One idea per post. Split big ideas into smaller ones.</li>
            <li>Public ideas can be built by anyone. That’s the point.</li>
          </ul>
          <Button type="submit" variant="idea" className="mt-5 w-full" disabled>
            Post idea
          </Button>
          <p className="mt-3 flex gap-2 text-xs leading-relaxed text-ink-muted">
            <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Posting needs an account. Sign-in arrives in Phase 1; this form saves nothing yet.
          </p>
        </div>
      </aside>
    </form>
  );
}
