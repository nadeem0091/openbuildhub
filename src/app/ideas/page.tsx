import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { Lightbulb } from "lucide-react";
import { getIdeas, getMakerMap } from "@/lib/data";
import { statusStation } from "@/lib/labels";
import type { IdeaStatus } from "@/lib/types";
import { PageHeader } from "@/components/page-header";
import { Pipeline } from "@/components/ideas/pipeline";
import { IdeaCard } from "@/components/idea-card";
import { ButtonLink, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Idea Board",
  description: "Describe the software you need. The community upvotes, makers propose, and the best proposal gets built.",
};

const stageStatuses: Record<string, IdeaStatus[]> = {
  open: ["open"],
  proposals: ["receiving_proposals"],
  building: ["builder_selected", "in_progress"],
  beta: ["beta"],
  built: ["completed"],
};

export default function IdeasPage(props: PageProps<"/ideas">) {
  return (
    <>
      <PageHeader title="Idea Board" intro="Need software that doesn’t exist yet? Describe it in plain words. Upvote the ideas you want too. Makers send proposals, and the idea owner chooses who builds it.">
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/ideas/new" variant="idea">
            <Lightbulb className="size-4" aria-hidden /> Share an idea
          </ButtonLink>
          <ButtonLink href="/ideas/built" variant="secondary">
            Wall of built ideas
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
  const q = (s: string) => `/ideas?${new URLSearchParams({ ...(stage ? { stage } : {}), ...(s === "new" ? { sort: s } : {}) })}`;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="max-w-4xl">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-ink-2">
          <span className="font-medium text-ink tabular">{list.length}</span> ideas
        </p>
        <div className="flex gap-1 rounded-[10px] border border-line p-0.5 text-[13px]">
          {[
            ["top", "Most wanted"],
            ["new", "Newest"],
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
        <EmptyState title="No ideas at this stage yet" body="Be the first to post one. Describe the problem and what the software should do." action={<ButtonLink href="/ideas/new" variant="idea">Share an idea</ButtonLink>} />
      )}
      </div>
    </div>
  );
}
