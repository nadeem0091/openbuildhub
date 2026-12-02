import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { getAuditLog } from "@/features/admin/queries";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("auditTitle") };
}

const FILTERS = ["", "setting", "role", "user", "trust", "product", "file", "idea", "report"];

export default function AdminAuditPage(props: PageProps<"/admin/audit">) {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="admin" next="/admin/audit">
        <Body searchParams={props.searchParams} />
      </AdminGate>
    </Suspense>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/admin/audit">["searchParams"] }) {
  const raw = (await searchParams).action;
  const action = typeof raw === "string" && FILTERS.includes(raw) ? raw : "";
  const [t, rows] = await Promise.all([getTranslations("admin"), getAuditLog(action)]);
  return (
    <>
      <AdminTitle title={t("auditTitle")} intro={t("auditIntro")} />
      <nav aria-label={t("auditFilter")} className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <a
            key={f || "all"}
            href={f ? `/admin/audit?action=${f}` : "/admin/audit"}
            aria-current={f === action ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-xs ${f === action ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2 hover:border-line-strong"}`}
          >
            {t(`auditKinds.${f || "all"}`)}
          </a>
        ))}
      </nav>
      <div className="overflow-x-auto rounded-xl elev-1">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="text-left text-xs text-ink-muted">
            <tr className="border-b border-line">
              <th className="px-4 py-2 font-normal">{t("colWhen")}</th>
              <th className="px-2 py-2 font-normal">{t("colWho")}</th>
              <th className="px-2 py-2 font-normal">{t("colWhat")}</th>
              <th className="px-4 py-2 font-normal">{t("colDetails")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="whitespace-nowrap px-4 py-2.5 text-xs text-ink-muted tabular">{r.date.slice(0, 16).replace("T", " ")}</td>
                <td className="px-2 py-2.5 text-ink-2">{r.actor ? `@${r.actor}` : t("system")}</td>
                <td className="px-2 py-2.5">
                  <span className="font-mono text-xs text-ink">{r.action}</span>
                  <span className="block font-mono text-[11px] text-ink-muted">
                    {r.targetType}
                    {r.targetId ? ` · ${r.targetId}` : ""}
                  </span>
                </td>
                <td className="max-w-md break-words px-4 py-2.5 font-mono text-[11px] text-ink-2">{Object.keys(r.details).length ? JSON.stringify(r.details) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-6 text-center text-sm text-ink-muted">{t("auditNone")}</p>}
      </div>
      <p className="mt-3 text-xs text-ink-muted">{t("auditNote")}</p>
    </>
  );
}
