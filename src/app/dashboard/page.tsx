import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUp, Bell, Bookmark, CalendarClock, CheckCircle2, CircleDot, HardDrive, Lightbulb, MessageSquare, Plus, ShieldCheck, Star } from "lucide-react";
import { getIdeasByMaker, getMaker, getProductsByMaker } from "@/lib/data";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Bone } from "@/components/skeleton";
import { getCurrentUserId } from "@/lib/supabase/server";
import { MyDashboard } from "@/features/products/my-dashboard";
import { getLabels } from "@/i18n/labels-server";
import { Avatar, ButtonLink, Chip, ProductGlyph } from "@/components/ui/primitives";
import { BuildLine } from "@/components/build-line";
import { formatCount } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("dashboard");
  return { title: t("title"), robots: { index: false } };
}

// Preview build: the dashboard shows one sample maker until sign-in exists (Phase 1).
const PREVIEW_USER = "ayesha-codes";

// Sample activity for the preview. Replaced by the notifications table in Phase 5.
const notifications = [
  { icon: Star, tone: "text-copper", text: "Sana Malik reviewed Dukaan Ledger (5 stars)", when: "2h ago" },
  { icon: ShieldCheck, tone: "text-emerald", text: "Dukaan Ledger 2.3.0 passed all scans and was approved", when: "Yesterday" },
  { icon: ArrowUp, tone: "text-copper", text: "Your idea “Token number display” reached 200 upvotes", when: "2 days ago" },
  { icon: MessageSquare, tone: "text-violet", text: "Mira Okafor sent a proposal for your idea", when: "3 days ago" },
];
const sparkline = [12, 18, 15, 22, 28, 24, 31, 35, 30, 41, 38, 46, 52, 49];

function Spark({ data }: { data: number[] }) {
  const max = Math.max(...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - (v / max) * 28}`).join(" ");
  return (
    <svg viewBox="0 0 100 32" className="h-8 w-24" preserveAspectRatio="none" aria-hidden>
      <polyline points={pts} fill="none" stroke="var(--primary)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
    </svg>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6"><Bone className="h-96 w-full rounded-xl" /></div>}>
      <DashboardForViewer />
    </Suspense>
  );
}

/** Signed in → your real dashboard. Signed out → the sample preview. */
async function DashboardForViewer() {
  if (await getCurrentUserId()) {
    return (
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
        <MyDashboard />
      </div>
    );
  }
  return <SampleDashboard />;
}

async function SampleDashboard() {
  const me = (await getMaker(PREVIEW_USER))!;
  const [products, ideas] = await Promise.all([getProductsByMaker(PREVIEW_USER), getIdeasByMaker(PREVIEW_USER)]);
  const downloads = products.reduce((n, p) => n + p.downloads, 0);
  const usedMb = products.reduce((n, p) => n + (p.hosting === "hosted" ? (p.sizeMb ?? 0) * Math.min(p.versions.length, 3) : 0), 0);
  const quotaMb = me.trustLevel === "verified" ? 5120 : 1024;
  const t = await getTranslations("dashboard");
  const L = await getLabels();

  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-10">
      <p className="mb-6 rounded-md border border-dashed border-line-strong px-3 py-2 text-xs text-ink-muted">{t("previewSignedOut")}</p>

      {/* Greeting + primary actions */}
      <div className="flex flex-wrap items-center gap-4">
        <Avatar maker={me} size={56} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-3xl font-semibold tracking-[-0.02em] text-ink">{t("welcome", { name: me.displayName.split(" ")[0] })}</h1>
          <p className="text-sm text-ink-muted">
            {t("followers", { trust: L.trust[me.trustLevel], count: formatCount(me.followers) })}
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/ideas/new" variant="secondary">
            <Lightbulb className="size-4 text-copper" aria-hidden /> {t("newIdea")}
          </ButtonLink>
          <ButtonLink href="/publish">
            <Plus className="size-4" aria-hidden /> {t("publish")}
          </ButtonLink>
        </div>
      </div>

      {/* KPI strip */}
      <dl className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg elev-2 p-4">
          <dt className="text-xs text-ink-muted">{t("downloadsAll")}</dt>
          <dd className="mt-1 flex items-end justify-between">
            <span className="font-display text-[28px] font-semibold leading-none text-ink tabular">{formatCount(downloads)}</span>
            <span className="flex flex-col items-end gap-0.5"><Spark data={sparkline} /><span className="text-[10px] text-ink-muted">{t("last14")}</span></span>
          </dd>
        </div>
        <div className="rounded-lg elev-2 p-4">
          <dt className="text-xs text-ink-muted">{t("karma")}</dt>
          <dd className="mt-1 font-display text-[28px] font-semibold leading-none text-ink tabular">{formatCount(me.karma)}</dd>
          <p className="mt-2 text-xs text-emerald">{t("karmaNote")}</p>
        </div>
        <div className="rounded-lg elev-2 p-4">
          <dt className="text-xs text-ink-muted">{t("avgRating")}</dt>
          <dd className="mt-1 font-display text-[28px] font-semibold leading-none text-ink tabular">{(products.reduce((n, p) => n + p.rating, 0) / products.length).toFixed(1)}</dd>
          <p className="mt-2 text-xs text-ink-muted">{t("reviews", { count: products.reduce((n, p) => n + p.reviewCount, 0) })}</p>
        </div>
        <div className="rounded-lg elev-2 p-4">
          <dt className="flex items-center justify-between text-xs text-ink-muted">
            {t("storage")} <HardDrive className="size-3.5" aria-hidden />
          </dt>
          <dd className="mt-1 font-display text-[28px] font-semibold leading-none text-ink tabular">
            {Math.round(usedMb)} <span className="text-sm font-normal text-ink-muted">{t("storageOf", { gb: quotaMb / 1024 })}</span>
          </dd>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted" role="meter" aria-valuenow={Math.round(usedMb)} aria-valuemin={0} aria-valuemax={quotaMb} aria-label={t("storageMeter")}>
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (usedMb / quotaMb) * 100)}%` }} />
          </div>
        </div>
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          {/* Needs attention */}
          <section className="rounded-xl border border-secondary-border bg-[linear-gradient(180deg,var(--secondary-subtle),transparent)] p-5">
            <h2 className="flex items-center gap-2 font-medium text-ink">
              <CalendarClock className="size-4 text-violet" aria-hidden /> {t("attention")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center gap-3 rounded-md bg-surface px-3 py-2.5">
                <CircleDot className="size-4 text-violet" aria-hidden />
                <span className="flex-1 text-ink">{t("attentionProposals")}</span>
                <Link href="/ideas/clinic-token-display#proposals" className="font-medium text-primary-text hover:underline">
                  {t("review")}
                </Link>
              </li>
              <li className="flex items-center gap-3 rounded-md bg-surface px-3 py-2.5">
                <CheckCircle2 className="size-4 text-emerald" aria-hidden />
                <span className="flex-1 text-ink">{t("attentionLive")}</span>
              </li>
            </ul>
          </section>

          {/* My products */}
          <section className="rounded-xl elev-1">
            <div className="flex items-center justify-between px-5 pb-2 pt-4">
              <h2 className="font-medium text-ink">{t("yourSoftware")}</h2>
              <Link href="/publish" className="text-sm text-primary-text hover:underline">
                {t("newVersion")}
              </Link>
            </div>
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-ink-muted">
                <tr className="border-b border-line">
                  <th className="px-5 py-2 font-normal">{t("colName")}</th>
                  <th className="hidden px-2 py-2 font-normal sm:table-cell">{t("colStatus")}</th>
                  <th className="px-2 py-2 text-right font-normal">{t("colDownloads")}</th>
                  <th className="hidden px-5 py-2 text-right font-normal sm:table-cell">{t("colRating")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((p) => (
                  <tr key={p.slug} className="hover:bg-hover">
                    <td className="px-5 py-3">
                      <Link href={`/products/${p.slug}`} className="flex items-center gap-3">
                        <ProductGlyph glyph={p.glyph} hue={p.hue} size={32} />
                        <span>
                          <span className="block font-medium text-ink">{p.title}</span>
                          <span className="font-mono text-xs text-ink-muted">v{p.version}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden px-2 py-3 sm:table-cell">
                      <Chip tone="emerald">{t("published")}</Chip>
                    </td>
                    <td className="px-2 py-3 text-right text-ink tabular">{formatCount(p.downloads)}</td>
                    <td className="hidden px-5 py-3 text-right text-ink tabular sm:table-cell">{p.rating.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Ideas */}
          <section className="grid gap-4 sm:grid-cols-2">
            {[...ideas.posted, ...ideas.building].map((i) => (
              <Link key={i.slug} href={`/ideas/${i.slug}`} className="rounded-lg elev-1 p-4 transition-colors hover:border-line-strong">
                <p className="text-xs text-ink-muted">{ideas.posted.includes(i) ? t("yourIdea") : t("youBuilt")}</p>
                <p className="mt-1 font-medium leading-snug text-ink">{i.title}</p>
                <BuildLine status={i.status} size="sm" showLabels={false} className="mt-4" />
                <p className="mt-3 inline-flex items-center gap-1 text-xs text-copper tabular">
                  <ArrowUp className="size-3" aria-hidden /> {i.votes}
                </p>
              </Link>
            ))}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-xl elev-1 p-5">
            <h2 className="flex items-center gap-2 font-medium text-ink">
              <Bell className="size-4 text-ink-muted" aria-hidden /> {t("notifications")}
            </h2>
            <ul className="mt-4 space-y-4">
              {notifications.map((n) => (
                <li key={n.text} className="flex gap-3 text-sm">
                  <n.icon className={`mt-0.5 size-4 shrink-0 ${n.tone}`} aria-hidden />
                  <div>
                    <p className="leading-snug text-ink">{n.text}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{n.when}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <section className="rounded-xl elev-1 p-5">
            <h2 className="font-medium text-ink">{t("trust")}</h2>
            <p className="mt-1 text-sm text-ink-2">{t("trustBody", { trust: L.trust[me.trustLevel] })}</p>
            <ol className="mt-4 flex gap-1.5" aria-label={t("trustLevels")}>
              {(["new", "contributor", "trusted", "verified"] as const).map((l, i, all) => (
                <li key={l} className="flex-1">
                  <span className={`block h-1.5 rounded-full ${all.indexOf(me.trustLevel) >= i ? "bg-primary" : "bg-surface-muted"}`} />
                  <span className="mt-1.5 block text-[11px] text-ink-muted">{L.trust[l]}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="grid grid-cols-2 gap-3 text-sm">
            <Link href="/explore" className="flex items-center gap-2 rounded-lg elev-1 p-3 text-ink-2 hover:text-ink">
              <Bookmark className="size-4" aria-hidden /> {t("bookmarks")}
            </Link>
            <Link href="/makers" className="flex items-center gap-2 rounded-lg elev-1 p-3 text-ink-2 hover:text-ink">
              <Star className="size-4" aria-hidden /> {t("following")}
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
