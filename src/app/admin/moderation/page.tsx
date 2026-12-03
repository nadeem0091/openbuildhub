import Link from "next/link";
import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ExternalLink, FileArchive, ShieldCheck } from "lucide-react";
import { Bone } from "@/components/skeleton";
import { Chip } from "@/components/ui/primitives";
import { getCurrentUserId } from "@/lib/supabase/server";
import { getLabels } from "@/i18n/labels-server";
import type { KindKey } from "@/lib/labels";
import { amIModerator, getModerationQueue, type QueueFile } from "@/features/moderation/queries";
import { FileDecision, ProductDecision } from "@/features/moderation/panel";
import { ScanResults } from "@/features/files/scan-results";
import { isScanRequired } from "@/lib/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("moderation");
  return { title: t("title"), robots: { index: false } };
}

export default function ModerationPage() {
  return (
    <div>
      <Suspense fallback={<Bone className="h-96 w-full rounded-xl" />}>
        <Queue />
      </Suspense>
    </div>
  );
}

const mb = (n: number) => `${(n / 1048576).toFixed(n < 10485760 ? 2 : 0)} MB`;
const fileTone = { pending: "violet", approved: "emerald", rejected: "ruby" } as const;

async function Queue() {
  if (!(await getCurrentUserId())) redirect("/login?next=/admin/moderation");
  const t = await getTranslations("moderation");
  if (!(await amIModerator())) {
    return <p className="rounded-lg border border-line bg-surface p-6 text-sm text-ink-2">{t("onlyMods")}</p>;
  }
  const [items, L] = await Promise.all([getModerationQueue(), getLabels()]);
  return (
    <>
      <header className="mb-8">
        <h1 className="flex items-center gap-2 font-display text-3xl font-semibold tracking-[-0.02em] text-ink">
          <ShieldCheck className="size-7 text-primary" aria-hidden /> {t("title")}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-2">{t("intro")}</p>
        <Link href="/admin/reports" className="mt-2 inline-block text-sm text-primary-text hover:underline">
          {t("toReports")}
        </Link>
      </header>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-line-strong p-8 text-center text-sm text-ink-muted">{t("empty")}</p>
      ) : (
        <ol className="space-y-6">
          {items.map((p) => (
            <li key={p.id} className="rounded-xl elev-1">
              <div className="flex flex-wrap items-start gap-3 border-b border-line px-5 py-4">
                <div className="min-w-0 flex-1">
                  <h2 className="font-medium text-ink">
                    {p.title} {p.version && <span className="font-mono text-xs text-ink-muted">v{p.version}</span>}
                  </h2>
                  <p className="text-sm text-ink-2">{p.tagline}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {p.owner && (
                      <>
                        <Link href={`/makers/${p.owner.username}`} className="hover:underline">
                          {t("by", { name: p.owner.name })}
                        </Link>{" "}
                        · {L.trust[p.owner.trust as keyof typeof L.trust] ?? p.owner.trust} ·{" "}
                      </>
                    )}
                    {p.kinds.map((k) => L.kind[k as KindKey]?.label ?? k).join(", ")} · {t("updated", { date: p.updatedAt })}
                  </p>
                </div>
                <Chip tone={p.status === "scanning" ? "neutral" : "violet"}>{t(`state.${p.status}`)}</Chip>
              </div>

              <div className="grid gap-5 px-5 py-4 md:grid-cols-2">
                <section>
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">{t("links")}</h3>
                  {p.links.length ? (
                    <ul className="space-y-1 text-sm">
                      {p.links.map((l) => (
                        <li key={l.url} className="truncate">
                          <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-primary-text hover:underline">
                            {l.url} <ExternalLink className="size-3" aria-hidden />
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-muted">{t("noLinks")}</p>
                  )}
                </section>
                <section className="md:row-span-2">
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">{t("decision")}</h3>
                  <ProductDecision productId={p.id} title={p.title} />
                </section>
                <section>
                  <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-muted">{t("files")}</h3>
                  {p.files.length ? (
                    <ul className="space-y-4">
                      {p.files.map((f) => (
                        <FileCard key={f.id} f={f} />
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-muted">{t("noFiles")}</p>
                  )}
                </section>
              </div>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

async function FileCard({ f }: { f: QueueFile }) {
  const t = await getTranslations("moderation");
  const scanned = ["clean", "suspicious", "error", "malicious"].includes(f.scanStatus);
  const unscanned = !scanned && f.scanStatus !== "uploading";
  const done = scanned || (unscanned && !(await isScanRequired()));
  return (
    <li className="rounded-lg border border-line bg-surface p-3">
      <div className="flex flex-wrap items-center gap-2">
        <FileArchive className="size-4 text-ink-muted" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{f.name}</span>
        <span className="text-xs text-ink-muted tabular">{mb(f.size)}</span>
        <Chip tone={f.scanStatus === "malicious" ? "ruby" : fileTone[f.approval as keyof typeof fileTone] ?? "neutral"}>{t(`fileState.${f.scanStatus === "malicious" ? "malicious" : f.approval}`)}</Chip>
      </div>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
        <dt className="text-ink-muted">{t("type")}</dt>
        <dd className="font-mono text-ink-2">{f.type ?? "—"}</dd>
        <dt className="text-ink-muted">SHA-256</dt>
        <dd className="truncate font-mono text-ink-2" title={f.sha256 ?? ""}>{f.sha256 ?? "—"}</dd>
        <dt className="text-ink-muted">{t("signer")}</dt>
        <dd className="text-ink-2">{f.signer ?? t("unsigned")}</dd>
      </dl>
      <div className="mt-3">{f.results.length ? <ScanResults rows={f.results} showDetails /> : <p className="text-xs text-ink-muted">{t("waitingScan")}</p>}</div>
      {f.approval === "pending" && (
        <div className="mt-3 border-t border-line pt-3">
          <FileDecision fileId={f.id} canApprove={done && f.scanStatus !== "malicious"} malicious={f.scanStatus === "malicious"} unscanned={unscanned} />
        </div>
      )}
      {f.reason && <p className="mt-2 text-xs text-error">{f.reason}</p>}
    </li>
  );
}
