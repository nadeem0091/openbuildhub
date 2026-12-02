import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { Chip } from "@/components/ui/primitives";
import { AdminGate, AdminTitle } from "@/features/admin/gate";
import { ResolveLegalRequest } from "@/features/legal/resolve";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("legalTitle") };
}

export default function AdminLegalPage() {
  return (
    <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
      <AdminGate need="moderator" next="/admin/legal">
        <Body />
      </AdminGate>
    </Suspense>
  );
}

async function Body() {
  const [t, tk, supabase] = await Promise.all([getTranslations("admin"), getTranslations("legal.copyright"), createClient()]);
  const { data } = supabase
    ? await supabase.from("takedown_requests").select("id, kind, name, email, organisation, work, infringing_url, status, resolution, created_at").order("created_at", { ascending: false }).limit(100)
    : { data: [] };
  const rows = data ?? [];
  return (
    <>
      <AdminTitle title={t("legalTitle")} intro={t("legalIntro")} />
      {rows.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-sm text-ink-muted">{t("legalNone")}</p>
      ) : (
        <ol className="space-y-4">
          {rows.map((r) => (
            <li key={r.id} className="rounded-xl elev-1 p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone={r.kind === "copyright" ? "ruby" : "neutral"}>{tk(`kinds.${r.kind as "copyright" | "privacy" | "other"}`)}</Chip>
                <Chip tone={r.status === "open" ? "copper" : "neutral"}>{t(`legalStatus.${r.status}`)}</Chip>
                <span className="text-xs text-ink-muted">{formatDate(r.created_at.slice(0, 10))}</span>
              </div>
              <p className="mt-3 text-sm text-ink">
                <span className="font-medium">{r.name}</span>
                {r.organisation ? ` · ${r.organisation}` : ""} · <a href={`mailto:${r.email}`} className="text-primary-text hover:underline">{r.email}</a>
              </p>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-2">{r.work}</p>
              {r.infringing_url && (
                <a href={r.infringing_url} target="_blank" rel="noopener noreferrer nofollow" className="mt-2 inline-block break-all text-sm text-primary-text hover:underline">
                  {r.infringing_url}
                </a>
              )}
              {r.status === "open" ? (
                <div className="mt-4 border-t border-line pt-4">
                  <ResolveLegalRequest id={r.id} />
                </div>
              ) : (
                r.resolution && <p className="mt-3 text-xs text-ink-muted">{r.resolution}</p>
              )}
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-ink-muted">{t("legalHowTo")}</p>
    </>
  );
}
