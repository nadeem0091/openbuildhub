import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { getOverview } from "@/features/admin/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("storageTitle") };
}

export default function AdminStoragePage() {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="moderator" next="/admin/storage">
        <Body />
      </AdminGate>
    </Suspense>
  );
}

const size = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(2)} GB` : `${(b / 1048576).toFixed(1)} MB`);

async function Body() {
  const [t, o] = await Promise.all([getTranslations("admin"), getOverview()]);
  if (!o) return <p className="text-sm text-error">{t("failed")}</p>;
  const s = o.storage;
  const used = s.approved_bytes + s.quarantine_bytes;
  const pct = s.budget_bytes ? Math.min(100, (used / s.budget_bytes) * 100) : 0;
  return (
    <>
      <AdminTitle title={t("storageTitle")} intro={t("storageIntro")} />
      <section className="rounded-xl elev-2 p-5">
        <p className="text-sm text-ink-2">{t("storageUsed", { used: size(used), budget: size(s.budget_bytes), pct: pct.toFixed(1) })}</p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface-muted" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={t("storageMeter")}>
          <div className={`h-full rounded-full ${pct > 85 ? "bg-error" : pct > 60 ? "bg-copper" : "bg-primary"}`} style={{ width: `${Math.max(1, pct)}%` }} />
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          {[
            [t("storageApproved"), size(s.approved_bytes)],
            [t("storageQuarantine"), size(s.quarantine_bytes)],
            [t("storageRejected"), size(s.rejected_bytes)],
            [t("storageFiles"), String(s.files)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-ink-muted">{k}</dt>
              <dd className="mt-1 font-medium text-ink tabular">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-ink-muted">{t("storageBudgetNote")}</p>
      </section>
      <section className="mt-6 rounded-xl elev-1 p-5">
        <h2 className="text-sm font-medium text-ink">{t("storageTop")}</h2>
        {s.top.length ? (
          <ol className="mt-3 space-y-1.5 text-sm">
            {s.top.map((x) => (
              <li key={x.username} className="flex items-center gap-3">
                <Link href={`/makers/${x.username}`} className="min-w-0 flex-1 truncate text-ink hover:underline">@{x.username}</Link>
                <span className="text-xs text-ink-muted">{t("filesCount", { n: x.files })}</span>
                <span className="w-24 text-right text-ink tabular">{size(x.bytes)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-ink-muted">{t("storageNone")}</p>
        )}
      </section>
    </>
  );
}
