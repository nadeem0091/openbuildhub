import Link from "next/link";
import { Suspense } from "react";
import type { Metadata } from "next";
import { GalleryHorizontal, LayoutGrid, List, X } from "lucide-react";
import { getCollectionProducts, getCollections, getMakerMap, getProducts } from "@/lib/data";
import { kinds, type KindKey } from "@/lib/labels";
import { getTranslations } from "next-intl/server";
import { getLabels } from "@/i18n/labels-server";
import type { Platform } from "@/lib/types";
import { kindIcon } from "@/components/platform-icon";
import { ProductCard, ProductFeature, ProductRow } from "@/components/product-card";
import { PageHeader } from "@/components/page-header";
import { ButtonLink, EmptyState, ProductGlyph } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("explore");
  return { title: t("title"), description: t("metaDescription") };
}

type Params = { q?: string; type?: string; platform?: string; sort?: string; view?: string; collection?: string };
const platforms: Platform[] = ["windows", "macos", "linux", "android", "web", "extension", "source"];
const sorts = [{ key: "trending" }, { key: "new" }, { key: "rating" }] as const;
const views = [
  { key: "grid", icon: LayoutGrid },
  { key: "list", icon: List },
  { key: "featured", icon: GalleryHorizontal },
] as const;

function href(cur: Params, patch: Partial<Params>) {
  const next = { ...cur, ...patch };
  const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]);
  const s = qs.toString();
  return s ? `/explore?${s}` : "/explore";
}

export default async function ExplorePage(props: PageProps<"/explore">) {
  const t = await getTranslations("explore");
  return (
    <>
      <PageHeader title={t("title")} intro={t("intro")} />
      <Suspense fallback={<div className="mx-auto h-96 max-w-7xl animate-pulse px-4 sm:px-6" />}>
        <Results searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/explore">["searchParams"] }) {
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const cur: Params = { q: one(raw.q), type: one(raw.type), platform: one(raw.platform), sort: one(raw.sort), view: one(raw.view), collection: one(raw.collection) };
  const kind = kinds.find((k) => k.key === cur.type)?.key as KindKey | undefined;
  const platform = platforms.find((p) => p === cur.platform);
  const sort = (sorts.find((s) => s.key === cur.sort)?.key ?? "trending") as "trending" | "new" | "rating";
  const view = views.find((v) => v.key === cur.view)?.key ?? "grid";

  const [all, makers, collections, coll] = await Promise.all([getProducts({ kind, platform, sort, q: cur.q }), getMakerMap(), getCollections(), cur.collection ? getCollectionProducts(cur.collection) : null]);
  const list = coll ? all.filter((p) => coll.items.some((c) => c.slug === p.slug)) : all;
  const browsing = !kind && !platform && !cur.q && !coll;
  const t = await getTranslations("explore");
  const tc = await getTranslations("collections");
  const L = await getLabels();

  const chip = (active: boolean) =>
    cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition-colors",
      active ? "border-primary-border bg-primary-soft text-primary-text" : "border-line text-ink-2 hover:border-line-strong hover:text-ink",
    );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      {/* Type rail */}
      <nav aria-label={t("typeNav")} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <Link href={href(cur, { type: undefined })} className={chip(!kind)} aria-current={!kind ? "page" : undefined}>
          {t("everything")}
        </Link>
        {kinds.map((k) => {
          const Icon = kindIcon[k.key];
          return (
            <Link key={k.key} href={href(cur, { type: k.key })} className={chip(kind === k.key)} aria-current={kind === k.key ? "page" : undefined}>
              <Icon className="size-3.5" aria-hidden /> {L.kind[k.key].label}
            </Link>
          );
        })}
      </nav>

      {/* Collections — only while browsing everything */}
      {browsing && (
        <section aria-labelledby="collections-h" className="mt-8">
          <h2 id="collections-h" className="mb-3 text-sm font-medium text-ink-2">
            {t("collections")}
          </h2>
          <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-5">
            {collections.map((c) => (
              <Link key={c.key} href={href(cur, { collection: c.key })} className="group w-60 shrink-0 snap-start rounded-lg elev-1 p-4 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong sm:w-auto">
                <div className="flex -space-x-1">
                  {c.glyphs.map((g) => (
                    <ProductGlyph key={g.slug} glyph={g.glyph} hue={g.hue} size={28} className="ring-2 ring-surface" />
                  ))}
                </div>
                <p className="mt-3 text-[15px] font-medium leading-snug text-ink">{tc(`${c.key}.label`)}</p>
                <p className="mt-0.5 text-xs leading-snug text-ink-muted">{tc(`${c.key}.blurb`)}</p>
                <p className="mt-2 text-xs text-ink-2 tabular">{t("items", { count: c.count })}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Toolbar */}
      <div className="sticky top-20 z-30 mt-4 flex flex-wrap items-center gap-3 rounded-[14px] glass px-3 py-2">
        <form action="/explore" role="search" className="flex min-w-0 flex-1 basis-56 items-center">
          {kind && <input type="hidden" name="type" value={kind} />}
          {platform && <input type="hidden" name="platform" value={platform} />}
          <label htmlFor="q" className="sr-only">
            {t("search")}
          </label>
          <input id="q" name="q" defaultValue={cur.q} placeholder={t("filterPlaceholder")} className="h-9 w-full rounded-[10px] border border-line bg-surface px-3 text-sm text-ink outline-none placeholder:text-ink-muted focus:border-primary-border" />
        </form>
        <label className="sr-only" htmlFor="platform-menu">
          {t("platform")}
        </label>
        <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto" id="platform-menu">
          <Link href={href(cur, { platform: undefined })} className={cn("shrink-0 rounded-[8px] px-2.5 py-1.5 text-[13px]", !platform ? "bg-nav-active text-ink" : "text-ink-2 hover:text-ink")}>
            {t("allPlatforms")}
          </Link>
          {platforms.map((p) => (
            <Link key={p} href={href(cur, { platform: p })} className={cn("shrink-0 rounded-[8px] px-2.5 py-1.5 text-[13px]", platform === p ? "bg-nav-active text-ink" : "text-ink-2 hover:text-ink")}>
              {L.platform[p]}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-1 rounded-[10px] border border-line p-0.5" role="group" aria-label={t("layout")}>
          {views.map((v) => (
            <Link key={v.key} href={href(cur, { view: v.key === "grid" ? undefined : v.key })} aria-label={t(`view.${v.key}`)} title={t(`view.${v.key}`)} aria-current={view === v.key ? "true" : undefined} className={cn("grid size-8 place-items-center rounded-[8px]", view === v.key ? "bg-nav-active text-ink" : "text-ink-muted hover:text-ink")}>
              <v.icon className="size-4" aria-hidden />
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-2" aria-live="polite">
          <span className="font-medium text-ink tabular">{list.length}</span> {t("results", { count: list.length })}
          {cur.q && <> {t("forQuery", { q: cur.q })}</>}
          {coll && (
            <Link href={href(cur, { collection: undefined })} className="ml-3 inline-flex items-center gap-1 rounded-full border border-primary-border bg-primary-soft px-2.5 py-0.5 text-xs text-primary-text hover:border-primary">
              {tc(`${cur.collection}.label`)} <X className="size-3" aria-label={t("removeCollection")} />
            </Link>
          )}
        </p>
        <div className="flex gap-1 text-[13px]">
          {sorts.map((s) => (
            <Link key={s.key} href={href(cur, { sort: s.key === "trending" ? undefined : s.key })} className={cn("rounded-[8px] px-2.5 py-1", sort === s.key ? "bg-nav-active text-ink" : "text-ink-muted hover:text-ink")}>
              {t(`sort.${s.key}`)}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {list.length === 0 ? (
          <EmptyState
            title={t("emptyTitle")}
            body={t("emptyBody")}
            action={
              <ButtonLink href={`/ideas/new${cur.q ? `?title=${encodeURIComponent(cur.q)}` : ""}`} variant="idea">
                {t("postAsIdea")}
              </ButtonLink>
            }
          />
        ) : view === "list" ? (
          <div className="rounded-lg elev-1 p-1.5">
            <div className="hidden gap-4 px-3 pb-1 pt-2 text-xs text-ink-muted sm:flex">
              <span className="flex-1 pl-[60px]">{t("col.name")}</span>
              <span className="w-36">{t("col.maker")}</span>
              <span className="hidden w-20 md:block">{t("col.platforms")}</span>
              <span className="w-12 text-right">{t("col.rating")}</span>
              <span className="w-20 text-right">{t("col.downloads")}</span>
              <span className="hidden w-40 text-right lg:block">{t("col.source")}</span>
            </div>
            <div className="divide-y divide-line">
              {list.map((p) => (
                <ProductRow key={p.slug} product={p} maker={makers[p.maker]} />
              ))}
            </div>
          </div>
        ) : view === "featured" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {list.map((p, i) => (
              <ProductFeature key={p.slug} product={p} maker={makers[p.maker]} className={i === 0 ? "lg:col-span-2" : undefined} />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((p) => (
              <ProductCard key={p.slug} product={p} maker={makers[p.maker]} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
