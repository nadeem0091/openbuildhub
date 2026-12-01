import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Lightbulb } from "lucide-react";
import { getIdeas, getMakerMap } from "@/lib/data";
import { statusStation } from "@/lib/labels";
import { getTranslations } from "next-intl/server";
import type { IdeaStatus } from "@/lib/types";
import { PageHeader } from "@/components/page-header";
import { Pipeline } from "@/components/ideas/pipeline";
import { IdeaCard } from "@/components/idea-card";
import { ButtonLink, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ideas");
  return { title: t("boardTitle"), description: t("boardMeta") };
}

const stageStatuses: Record<string, IdeaStatus[]> = {
  open: ["open"],
  proposals: ["receiving_proposals"],
  building: ["builder_selected", "in_progress"],
  beta: ["beta"],
  built: ["completed"],
};

export default async function IdeasPage(props: PageProps<"/ideas">) {
  const t = await getTranslations("ideas");
  return (
    <>
      <PageHeader title={t("boardTitle")} intro={t("boardIntro")}>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/ideas/new" variant="idea">
            <Lightbulb className="size-4" aria-hidden /> {t("shareIdea")}
          </ButtonLink>
          <ButtonLink href="/ideas/built" variant="secondary">
            {t("wall")}
          </ButtonLink>
        </div>
        <Suspense fallback={<div className="mt-8 h-32" />}>
          <PipelineFromParams searchParams={props.searchParams} />
        </Suspense>
      </PageHeader>
      <Suspense fallback={<div className="mx-auto h-96 max-w-7xl px-4" />}>
        <Board searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

const pick = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

async function PipelineFromParams({ searchParams }: { searchParams: PageProps<"/ideas">["searchParams"] }) {
  const stage = pick((await searchParams).stage);
  const all = await getIdeas();
  const counts = [0, 0, 0, 0, 0];
  for (const i of all) counts[statusStation[i.status]]++;
  return <Pipeline counts={counts} active={stage} />;
}

async function Board({ searchParams }: { searchParams: PageProps<"/ideas">["searchParams"] }) {
  const sp = await searchParams;
  const stage = pick(sp.stage);
  const sort = pick(sp.sort) === "new" ? "new" : "top";
  const [list, makers] = await Promise.all([getIdeas({ status: stage ? stageStatuses[stage] : undefined, sort }), getMakerMap()]);
  const t = await getTranslations("ideas");
  const q = (s: string) => `/ideas?${new URLSearchParams({ ...(stage ? { stage } : {}), ...(s === "new" ? { sort: s } : {}) })}`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-ink-2">
          <span className="font-medium text-ink tabular">{list.length}</span> {t("count", { count: list.length })}
        </p>
        <div className="flex gap-1 rounded-[10px] border border-line p-0.5 text-[13px]">
          {[
            ["top", t("sortTop")],
            ["new", t("sortNew")],
          ].map(([k, label]) => (
            <Link key={k} href={q(k)} className={cn("rounded-[8px] px-3 py-1.5", sort === k ? "bg-nav-active text-ink" : "text-ink-muted hover:text-ink")}>
              {label}
            </Link>
          ))}
        </div>
      </div>
      {list.length ? (
        <div className="grid gap-3">
          {list.map((i) => (
            <IdeaCard key={i.slug} idea={i} makers={makers} />
          ))}
        </div>
      ) : (
        <EmptyState title={t("emptyTitle")} body={t("emptyBody")} action={<ButtonLink href="/ideas/new" variant="idea">{t("shareIdea")}</ButtonLink>} />
      )}
      </div>
    </div>
  );
}
