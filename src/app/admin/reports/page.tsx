import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Flag } from "lucide-react";
import { Bone } from "@/components/skeleton";
import { Chip } from "@/components/ui/primitives";
import { getCurrentUserId } from "@/lib/supabase/server";
import { amIModerator } from "@/features/moderation/queries";
import { getOpenReports } from "@/features/reports/queries";
import { ResolveReport } from "@/features/reports/resolve";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("reports");
  return { title: t("queueTitle"), robots: { index: false } };
}

export default function ReportsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
        <Queue />
      </Suspense>
    </div>
  );
}

async function Queue() {
  if (!(await getCurrentUserId())) redirect("/login?next=/admin/reports");
  const t = await getTranslations("reports");
  if (!(await amIModerator())) return <p className="rounded-lg border border-line bg-surface p-6 text-sm text-ink-2">{t("onlyMods")}</p>;
  const groups = await getOpenReports();
  return (
    <>
      <header className="mb-8">
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
          <Flag className="size-7 text-ruby" aria-hidden /> {t("queueTitle")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-2">{t("queueIntro")}</p>
        <Link href="/admin/moderation" className="mt-2 inline-block text-sm text-primary-text hover:underline">{t("toModeration")}</Link>
      </header>
      {groups.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ol className="space-y-4">
          {groups.map((g) => (
            <li key={`${g.targetType}:${g.targetId}`} className="rounded-xl elev-1 p-5">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-ink-muted">{t(`targets.${g.targetType}`)}</p>
                  {g.link ? (
                    <Link href={g.link} className="font-medium text-ink hover:underline">{g.label}</Link>
                  ) : (
                    <p className="font-medium text-ink">{g.label}</p>
                  )}
                </div>
                {g.hidden && <Chip tone="copper">{t("autoHidden")}</Chip>}
                {g.reasons.map((r) => (
                  <Chip key={r} tone={r === "malware" ? "ruby" : "neutral"}>{t(`reasons.${r}`)}</Chip>
                ))}
                <span className="text-sm text-ink-2 tabular">{t("count", { count: g.count })}</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-sm">
                {g.details.map((d, i) => (
                  <li key={i} className="text-ink-2">
                    <span className="text-ink-muted">{d.reporter} · {formatDate(d.date)} · {t(`reasons.${d.reason}`)}</span>
                    {d.text && <span className="block text-ink">{d.text}</span>}
                  </li>
                ))}
              </ul>
              <div className="mt-4 border-t border-line pt-4">
                <ResolveReport reportId={g.firstId} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
