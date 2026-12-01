import Link from "next/link";
import { ArrowUp, MessageSquare, Users } from "lucide-react";
import type { Idea, Maker } from "@/lib/types";
import { useTranslations } from "next-intl";
import { useLabels } from "@/i18n/labels";
import { cn, formatCount } from "@/lib/utils";
import { Avatar } from "@/components/ui/primitives";
import { BuildLine } from "@/components/build-line";
import { PlatformIcons } from "@/components/platform-icon";

export function IdeaCard({ idea, makers, className }: { idea: Idea; makers: Record<string, Maker>; className?: string }) {
  const builder = idea.proposals.find((p) => p.selected);
  const builderMaker = builder ? makers[builder.maker] : undefined;
  const lastUpdate = idea.updates.at(-1);
  const t = useTranslations("common");
  const L = useLabels();

  return (
    <article className={cn("group relative flex gap-4 rounded-lg elev-1 p-4 transition-[border-color,box-shadow] duration-200 hover:border-line-strong sm:p-5", className)}>
      {/* vote column — the real toggle arrives with auth in Phase 4 */}
      <div className="flex w-12 shrink-0 flex-col items-center gap-0.5 self-start rounded-md border border-line bg-surface-muted py-2 text-copper">
        <ArrowUp className="size-4" aria-hidden />
        <span className="font-display text-[15px] font-semibold tabular text-ink">{formatCount(idea.votes)}</span>
        <span className="sr-only">{t("upvotes")}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
          <span className={cn("font-medium", idea.status === "completed" ? "text-emerald" : idea.status === "open" ? "text-copper" : "text-violet")}>{L.status[idea.status]}</span>
          <PlatformIcons platforms={idea.platforms} />
        </div>
        <h3 className="font-display text-[17px] font-semibold leading-snug tracking-[-0.01em] text-ink">
          <Link href={`/ideas/${idea.slug}`} className="after:absolute after:inset-0 after:rounded-lg">
            {idea.title}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-2">{idea.problem}</p>
        <BuildLine status={idea.status} size="sm" showLabels={false} className="mt-4" />
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-muted">
          {builderMaker ? (
            <span className="inline-flex items-center gap-1.5">
              <Avatar maker={builderMaker} size={18} /> {t(idea.status === "completed" ? "builtIt" : "isBuilding", { name: builderMaker.displayName })}
              {lastUpdate && idea.status !== "completed" && <span className="tabular">{t("percentDone", { pct: lastUpdate.progress })}</span>}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Users className="size-3.5" aria-hidden />
              {idea.proposals.length ? t("proposals", { count: idea.proposals.length }) : t("noBuilder")}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="size-3.5" aria-hidden /> {idea.comments}
          </span>
        </div>
      </div>
    </article>
  );
}
