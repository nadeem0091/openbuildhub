import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { getLabels } from "@/i18n/labels-server";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { getOverview } from "@/features/admin/queries";
import type { IdeaStatus, TrustLevel } from "@/lib/types";
import { formatCount } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("overviewTitle") };
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="moderator" next="/admin">
        <Body />
      </AdminGate>
    </Suspense>
  );
}

const gb = (b: number) => `${(b / 1024 ** 3).toFixed(b < 1024 ** 3 ? 2 : 1)} GB`;

async function Body() {
  const [t, tm, L, o] = await Promise.all([getTranslations("admin"), getTranslations("myDashboard"), getLabels(), getOverview()]);
  if (!o) return <p className="text-sm text-error">{t("failed")}</p>;
  const used = o.storage.approved_bytes + o.storage.quarantine_bytes;
  const tiles = [
    { label: t("tiles.reviewQueue"), value: o.review_queue, href: "/admin/moderation", hot: o.review_queue > 0 },
    { label: t("tiles.filesPending"), value: o.files_pending, href: "/admin/moderation", hot: o.files_pending > 0 },
    { label: t("tiles.openReports"), value: o.open_reports, href: "/admin/reports", hot: o.open_reports > 0 },
    { label: t("tiles.users"), value: o.users, sub: t("tiles.new7d", { n: o.users_7d }), href: "/admin/users" },
    { label: t("tiles.downloads7d"), value: o.downloads_7d },
    { label: t("tiles.storage"), value: gb(used), sub: t("tiles.ofBudget", { budget: gb(o.storage.budget_bytes) }), href: "/admin/storage" },
  ];
  return (
    <>
      <AdminTitle title={t("overviewTitle")} intro={t("overviewIntro")} />
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {tiles.map((x) => {
          const inner = (
            <>
              <dt className="text-xs text-ink-muted">{x.label}</dt>
              <dd className={`mt-1 font-display text-[28px] font-semibold leading-none tabular ${x.hot ? "text-copper" : "text-ink"}`}>{typeof x.value === "number" ? formatCount(x.value) : x.value}</dd>
              {x.sub && <p className="mt-2 text-xs text-ink-muted">{x.sub}</p>}
            </>
          );
          return x.href ? (
            <Link key={x.label} href={x.href} className="rounded-lg elev-2 p-4 transition-colors hover:border-line-strong">
              {inner}
            </Link>
          ) : (
            <div key={x.label} className="rounded-lg elev-2 p-4">
              {inner}
            </div>
          );
        })}
      </dl>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <Breakdown title={t("bySoftware")} rows={Object.entries(o.products ?? {}).map(([k, n]) => [tm.has(`state.${k}`) ? tm(`state.${k}`) : k, n])} />
        <Breakdown title={t("byIdeas")} rows={Object.entries(o.ideas ?? {}).map(([k, n]) => [L.status[k as IdeaStatus] ?? k, n])} />
        <Breakdown title={t("byTrust")} rows={Object.entries(o.trust ?? {}).map(([k, n]) => [L.trust[k as TrustLevel] ?? k, n])} />
      </div>
    </>
  );
}

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section className="rounded-xl elev-1 p-5">
      <h2 className="text-sm font-medium text-ink">{title}</h2>
      <ul className="mt-3 space-y-1.5 text-sm">
        {rows.sort((a, b) => b[1] - a[1]).map(([k, n]) => (
          <li key={k} className="flex justify-between gap-3">
            <span className="text-ink-2">{k}</span>
            <span className="text-ink tabular">{formatCount(n)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
