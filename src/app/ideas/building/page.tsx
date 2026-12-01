import Link from "next/link";
import type { Metadata } from "next";
import { getIdeas, getMakerMap } from "@/lib/data";
import { getTranslations } from "next-intl/server";
import { getLabels } from "@/i18n/labels-server";
import { PageHeader } from "@/components/page-header";
import { Avatar } from "@/components/ui/primitives";
import { BuildLine } from "@/components/build-line";
import { PlatformIcons } from "@/components/platform-icon";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ideas");
  return { title: t("buildingTitle"), description: t("buildingMeta") };
}

export default async function BuildingPage() {
  const [list, makers] = await Promise.all([getIdeas({ status: ["builder_selected", "in_progress", "beta"] }), getMakerMap()]);
  const t = await getTranslations("ideas");
  const L = await getLabels();
  return (
    <>
      <PageHeader title={t("buildingTitle")} intro={t("buildingIntro")} />
      <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:px-6 md:grid-cols-2 xl:grid-cols-3">
        {list.map((idea) => {
          const sel = idea.proposals.find((p) => p.selected)!;
          const b = makers[sel.maker];
          const last = idea.updates.at(-1);
          const pct = last?.progress ?? 0;
          return (
            <article key={idea.slug} className="group relative flex flex-col rounded-xl elev-2 p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-violet">
                  <span className="live-dot size-1.5 rounded-full bg-violet" aria-hidden /> {L.status[idea.status]}
                </span>
                <PlatformIcons platforms={idea.platforms} />
              </div>
              <h2 className="mt-3 font-display text-lg font-semibold leading-snug text-ink">
                <Link href={`/ideas/${idea.slug}#build`} className="after:absolute after:inset-0 after:rounded-xl">
                  {idea.title}
                </Link>
              </h2>
              {/* progress dial */}
              <div className="mt-5 flex items-center gap-4">
                <svg viewBox="0 0 44 44" className="size-16 shrink-0 -rotate-90" aria-hidden>
                  <defs>
                    <linearGradient id={`ring-${idea.slug}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="var(--accent-purple)" />
                      <stop offset="1" stopColor="var(--primary-text)" />
                    </linearGradient>
                  </defs>
                  <circle cx="22" cy="22" r="18" fill="none" stroke="var(--border)" strokeWidth="4" />
                  <circle cx="22" cy="22" r="18" fill="none" stroke={`url(#ring-${idea.slug})`} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(pct / 100) * 113} 113`} />
                </svg>
                <div className="min-w-0">
                  <p className="font-display text-2xl font-semibold text-ink tabular">{pct}%</p>
                  <p className="text-xs text-ink-muted">{t("estimate")}</p>
                </div>
              </div>
              {last ? (
                <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-2">
                  “{last.text}” <span className="text-ink-muted">{formatDate(last.date)}</span>
                </p>
              ) : (
                <p className="mt-4 text-sm text-ink-muted">{t("noUpdate")}</p>
              )}
              <div className="mt-auto pt-5">
                <BuildLine status={idea.status} size="sm" showLabels={false} />
                <p className="mt-4 flex items-center gap-2 text-sm text-ink-2">
                  <Avatar maker={b} size={24} /> {b.displayName}
                  <span className="ml-auto text-xs text-ink-muted">{sel.stack}</span>
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
