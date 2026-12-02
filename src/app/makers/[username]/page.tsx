import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MakerFollow } from "@/features/community/sections";
import type { Metadata } from "next";
import { Heart, MapPin } from "lucide-react";
import { getIdeasByMaker, getMaker, getMakerMap, getMakerUsernames, getProductsByMaker } from "@/lib/data";
import { Avatar, Chip, TrustBadge } from "@/components/ui/primitives";
import { getTranslations } from "next-intl/server";
import { ProductCard } from "@/components/product-card";
import { IdeaCard } from "@/components/idea-card";
import { formatCount, formatDate, hueStyle } from "@/lib/utils";

export async function generateStaticParams() {
  // Cache Components needs at least one address at build time; on an empty site that one shows "not found".
  const names = await getMakerUsernames();
  return (names.length ? names : ["_none"]).map((username) => ({ username }));
}

export async function generateMetadata(props: PageProps<"/makers/[username]">): Promise<Metadata> {
  const m = await getMaker((await props.params).username);
  return m ? { title: m.displayName, description: m.bio } : {};
}

export default async function MakerPage(props: PageProps<"/makers/[username]">) {
  const { username } = await props.params;
  const maker = await getMaker(username);
  if (!maker) notFound();
  const [products, ideas, makers] = await Promise.all([getProductsByMaker(username), getIdeasByMaker(username), getMakerMap()]);
  const downloads = products.reduce((n, p) => n + p.downloads, 0);
  const solved = products.filter((p) => p.forIdea).length;
  const t = await getTranslations("makers");

  return (
    <div style={hueStyle(maker.hue)} className="tint">
      <header className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_26rem_at_15%_-10%,var(--tint-soft),transparent_70%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
          <div className="flex flex-col gap-6 md:flex-row md:items-end">
            <Avatar maker={maker} size={104} className="ring-4" />
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink">{maker.displayName}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-muted">
                <span>@{maker.username}</span>
                <TrustBadge level={maker.trustLevel} />
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {maker.location}
                </span>
                <span>{t("joined", { date: formatDate(maker.joined) })}</span>
              </p>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-ink-2">{maker.bio}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {maker.skills.map((s) => (
                  <Chip key={s}>{s}</Chip>
                ))}
              </div>
            </div>
            <Suspense fallback={null}>
              <MakerFollow username={maker.username} />
            </Suspense>
            {maker.supportUrl && (
              <a
                href={maker.supportUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="inline-flex items-center gap-2 self-start rounded-md border border-line px-3 py-2 text-sm text-ink-2 transition-colors hover:border-line-strong hover:text-ink md:self-auto"
              >
                <Heart className="size-4 text-ruby" aria-hidden /> {t("support", { name: maker.displayName.split(" ")[0] })}
                <span className="sr-only">{t("external")}</span>
              </a>
            )}
          </div>
          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
            {[
              [t("stat.published"), products.length],
              [t("stat.downloads"), formatCount(downloads)],
              [t("stat.solved"), solved],
              [t("stat.karma"), formatCount(maker.karma)],
            ].map(([k, v]) => (
              <div key={k as string} className="bg-surface/80 px-4 py-3 backdrop-blur">
                <dt className="text-xs text-ink-muted">{k}</dt>
                <dd className="font-display text-2xl font-semibold text-ink tabular">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6">
        <section>
          <h2 className="mb-5 font-display text-xl font-semibold text-ink">{t("published")}</h2>
          {products.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.slug} product={p} maker={maker} />
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-2">{t("nothingYet", { name: maker.displayName })}</p>
          )}
        </section>
        {(ideas.building.length > 0 || ideas.posted.length > 0) && (
          <section className="grid gap-8 lg:grid-cols-2">
            {ideas.building.length > 0 && (
              <div>
                <h2 className="mb-4 font-display text-xl font-semibold text-ink">{t("buildingFor")}</h2>
                <div className="grid gap-3">
                  {ideas.building.map((i) => (
                    <IdeaCard key={i.slug} idea={i} makers={makers} />
                  ))}
                </div>
              </div>
            )}
            {ideas.posted.length > 0 && (
              <div>
                <h2 className="mb-4 font-display text-xl font-semibold text-ink">{t("ideasPosted")}</h2>
                <div className="grid gap-3">
                  {ideas.posted.map((i) => (
                    <IdeaCard key={i.slug} idea={i} makers={makers} />
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
