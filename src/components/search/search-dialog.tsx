"use client";

import { Command } from "cmdk";
import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowUp, Clock, Compass, Lightbulb, Search, Upload, User } from "lucide-react";
import type { SearchIndex } from "@/lib/data";
import { useTranslations } from "next-intl";
import { useLabels } from "@/i18n/labels";
import { Avatar, ProductGlyph } from "@/components/ui/primitives";
import { formatCount } from "@/lib/utils";

const RECENT_KEY = "obh:recent-searches";

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]").slice(0, 5);
  } catch {
    return [];
  }
}
function pushRecent(q: string) {
  if (!q.trim()) return;
  try {
    const next = [q.trim(), ...readRecent().filter((r) => r !== q.trim())].slice(0, 5);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: recent searches are a convenience only */
  }
}

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 text-sm text-ink-2 aria-selected:bg-selected aria-selected:text-ink data-[disabled=true]:opacity-50";
const groupClass =
  "[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-ink-muted";

export function SearchDialog({ index, open, onOpenChange }: { index: SearchIndex; open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const t = useTranslations("search");
  const L = useLabels();
  const [query, setQuery] = useState("");
  // Read only while open (client-side, after hydration), so the server never needs it.
  const recent = useMemo(() => (open ? readRecent() : []), [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest("input, textarea, [contenteditable=true]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const go = (href: string) => {
    pushRecent(query);
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-spatial-overlay backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }} />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                className="fixed inset-x-3 top-[8vh] z-50 mx-auto max-w-2xl overflow-hidden rounded-xl glass-strong lit-border sm:top-[12vh]"
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                <Dialog.Title className="sr-only">{t("title")}</Dialog.Title>
                <Command label={t("placeholder")} loop>
                  <div className="flex items-center gap-3 border-b border-line px-4">
                    <Search className="size-5 text-ink-muted" aria-hidden />
                    <Command.Input
                      value={query}
                      onValueChange={setQuery}
                      placeholder={t("placeholder")}
                      className="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-muted focus-visible:outline-none"
                    />
                    <kbd className="hidden rounded-md border border-line px-1.5 py-0.5 text-[11px] text-ink-muted sm:block">{t("esc")}</kbd>
                  </div>
                  <Command.List className="max-h-[min(60vh,480px)] overflow-y-auto p-2">
                    <Command.Empty className="px-3 py-10 text-center text-sm text-ink-2">
                      {t("noMatch", { q: query })}{" "}
                      <button className="font-medium text-copper underline-offset-4 hover:underline" onClick={() => go(`/ideas/new?title=${encodeURIComponent(query)}`)}>
                        {t("postIt")}
                      </button>
                    </Command.Empty>

                    {!query && recent.length > 0 && (
                      <Command.Group heading={t("recent")} className={groupClass}>
                        {recent.map((r) => (
                          <Command.Item key={r} value={`recent ${r}`} onSelect={() => setQuery(r)} className={itemClass}>
                            <Clock className="size-4 text-ink-muted" aria-hidden /> {r}
                          </Command.Item>
                        ))}
                      </Command.Group>
                    )}

                    <Command.Group heading={t("software")} className={groupClass}>
                      {index.products.map((p) => (
                        <Command.Item key={p.slug} value={`${p.title} ${p.tagline}`} onSelect={() => go(`/products/${p.slug}`)} className={itemClass}>
                          <ProductGlyph glyph={p.glyph} hue={p.hue} size={28} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-ink">{p.title}</span>
                            <span className="block truncate text-xs text-ink-muted">{p.tagline}</span>
                          </span>
                          <span className="hidden text-xs text-ink-muted sm:block">{p.platforms.map((x) => L.platform[x]).join(", ")}</span>
                        </Command.Item>
                      ))}
                    </Command.Group>

                    <Command.Group heading={t("ideas")} className={groupClass}>
                      {index.ideas.map((i) => (
                        <Command.Item key={i.slug} value={`idea ${i.title}`} onSelect={() => go(`/ideas/${i.slug}`)} className={itemClass}>
                          <span className="grid size-7 place-items-center rounded-lg bg-warning-bg text-copper">
                            <Lightbulb className="size-4" aria-hidden />
                          </span>
                          <span className="min-w-0 flex-1 truncate text-ink">{i.title}</span>
                          <span className="hidden text-xs text-ink-muted sm:inline">{L.status[i.status]}</span>
                          <span className="inline-flex w-12 items-center justify-end gap-0.5 text-xs text-ink-muted tabular">
                            <ArrowUp className="size-3" aria-hidden />
                            {formatCount(i.votes)}
                          </span>
                        </Command.Item>
                      ))}
                    </Command.Group>

                    <Command.Group heading={t("makers")} className={groupClass}>
                      {index.makers.map((m) => (
                        <Command.Item key={m.username} value={`maker ${m.displayName} ${m.username}`} onSelect={() => go(`/makers/${m.username}`)} className={itemClass}>
                          <Avatar maker={m} size={28} />
                          <span className="flex-1 text-ink">{m.displayName}</span>
                          <span className="text-xs text-ink-muted">@{m.username}</span>
                        </Command.Item>
                      ))}
                    </Command.Group>

                    <Command.Group heading={t("goTo")} className={groupClass}>
                      <Command.Item value="explore all software browse" onSelect={() => go("/explore")} className={itemClass}>
                        <Compass className="size-4 text-ink-muted" aria-hidden /> {t("exploreAll")}
                      </Command.Item>
                      <Command.Item value="share an idea post" onSelect={() => go("/ideas/new")} className={itemClass}>
                        <Lightbulb className="size-4 text-copper" aria-hidden /> {t("shareIdea")}
                      </Command.Item>
                      <Command.Item value="publish upload software template" onSelect={() => go("/publish")} className={itemClass}>
                        <Upload className="size-4 text-primary" aria-hidden /> {t("publish")}
                      </Command.Item>
                      <Command.Item value="dashboard my account" onSelect={() => go("/dashboard")} className={itemClass}>
                        <User className="size-4 text-ink-muted" aria-hidden /> {t("dashboard")}
                      </Command.Item>
                    </Command.Group>
                  </Command.List>
                  <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-xs text-ink-muted sm:flex">
                    <span>
                      <kbd className="font-sans">↑↓</kbd> {t("move")}
                    </span>
                    <span>
                      <kbd className="font-sans">Enter</kbd> {t("open")}
                    </span>
                    <span className="ml-auto">{t("covers")}</span>
                  </div>
                </Command>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
