import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { ArrowUp } from "lucide-react";
import { Bone } from "@/components/skeleton";
import { getLabels } from "@/i18n/labels-server";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { getAdminIdeas } from "@/features/admin/queries";
import { IdeaActions } from "@/features/admin/controls";
import type { IdeaStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("ideasTitle") };
}

export default function AdminIdeasPage(props: PageProps<"/admin/ideas">) {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="moderator" next="/admin/ideas">
        <Body searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/ideas">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = typeof raw === "string" ? raw.slice(0, 60) : "";
  const [t, L, ideas] = await Promise.all([getTranslations("admin"), getLabels(), getAdminIdeas(q)]);
  return (
    <>
      <AdminTitle title={t("ideasTitle")} intro={t("ideasIntro")} />
      <form className="mb-5 flex gap-2" role="search">
        <label htmlFor="idea-q" className="sr-only">{t("searchIdeas")}</label>
        <input id="idea-q" name="q" defaultValue={q} placeholder={t("searchIdeas")} className="w-full max-w-sm rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink" />
        <button type="submit" className="rounded-md border border-line px-3 text-sm text-ink hover:bg-hover">{t("search")}</button>
      </form>
      <ul className="divide-y divide-line rounded-xl elev-1">
        {ideas.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3" data-idea={i.slug}>
            <div className="min-w-0 flex-1">
              <Link href={`/ideas/${i.slug}`} className="font-medium text-ink hover:underline">{i.title}</Link>
              <p className="text-xs text-ink-muted">
                <span className="font-mono">{i.slug}</span> · {L.status[i.status as IdeaStatus] ?? i.status} · {formatDate(i.created)}
                {i.closedReason ? ` · ${i.closedReason}` : ""}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-sm text-copper tabular">
              <ArrowUp className="size-3.5" aria-hidden /> {i.votes}
            </span>
            <IdeaActions id={i.id} title={i.title} status={i.status} />
          </li>
        ))}
      </ul>
      {ideas.length === 0 && <p className="p-6 text-center text-sm text-ink-muted">{t("noIdeas")}</p>}
    </>
  );
}
