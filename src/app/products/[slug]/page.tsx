import Link from "next/link";
import { env } from "@/lib/env";
import { ReportSlot } from "@/features/reports/slot";
import { Suspense } from "react";
import { Bone } from "@/components/skeleton";
import { ProductViewerActions, ReviewsBlock } from "@/features/community/sections";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlertTriangle, Calendar, Download, ExternalLink, Flag, GitBranch, HardDrive, Info, KeyRound, Lightbulb, ScanLine, ShieldCheck, UserCheck } from "lucide-react";
import { ScanResults } from "@/features/files/scan-results";
import { getIdea, getMakerMap, getProduct, getProductSlugs, getProductsByMaker, getReviews, USING_DEMO_DATA } from "@/lib/data";
import { licenseKey } from "@/lib/labels";
import { getTranslations } from "next-intl/server";
import { getLabels } from "@/i18n/labels-server";
import { Avatar, BuildBadge, Chip, MakerLink, ProductGlyph, Rating, TrustBadge } from "@/components/ui/primitives";
import { ProductScreen } from "@/components/product-screen";
import { ProductCard } from "@/components/product-card";
import { BuildLine } from "@/components/build-line";
import { CopyHash } from "@/components/copy-hash";
import { formatCount, formatDate, hueStyle } from "@/lib/utils";

export async function generateStaticParams() {
  // Cache Components needs at least one address at build time; on an empty site that one shows "not found".
  const slugs = await getProductSlugs();
  return (slugs.length ? slugs : ["_none"]).map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProduct(slug);
  return p ? { title: p.title, description: p.tagline, alternates: { canonical: `/products/${p.slug}` }, openGraph: { title: p.title, description: p.tagline, type: "website" } } : {};
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [makers, reviews, idea, more] = await Promise.all([getMakerMap(), getReviews(slug), product.forIdea ? getIdea(product.forIdea) : null, getProductsByMaker(product.maker)]);
  const maker = makers[product.maker];
  const t = await getTranslations("product");
  const tc = await getTranslations("common");
  const L = await getLabels();
  const lic = L.license[licenseKey(product.license)];
  const hasAndroid = product.platforms.includes("android");
  const source = product.linkKind ? L.linkKind[product.linkKind] : (product.externalSource ?? "");
  // structured data for search engines and AI assistants (schema.org SoftwareApplication)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: product.title,
    description: product.tagline,
    url: `${env.siteUrl.replace(/\/$/, "")}/products/${product.slug}`,
    applicationCategory: product.category || undefined,
    operatingSystem: product.platforms.map((p) => L.platform[p]).join(", "),
    softwareVersion: product.version || undefined,
    datePublished: product.released,
    dateModified: product.updated,
    license: lic.name,
    author: maker ? { "@type": "Person", name: maker.displayName, url: `${env.siteUrl.replace(/\/$/, "")}/makers/${maker.username}` } : undefined,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    aggregateRating: product.reviewCount > 0 ? { "@type": "AggregateRating", ratingValue: product.rating, ratingCount: product.reviewCount } : undefined,
  };

  return (
    <article style={hueStyle(product.hue)} className="tint">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {/* ------------ Header band ------------ */}
      <header className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70rem_30rem_at_20%_-10%,var(--tint-soft),transparent_70%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pt-12">
          <nav aria-label={t("breadcrumb")} className="mb-6 text-sm text-ink-muted">
            <Link href="/explore" className="hover:text-ink">
              {t("explore")}
            </Link>
            <span className="mx-2">/</span>
            <span className="text-ink-2">{product.category}</span>
          </nav>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ProductGlyph glyph={product.glyph} hue={product.hue} size={84} className="rounded-[24px]" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">{product.title}</h1>
                <Chip tone="emerald" className="mt-1">
                  {tc("free")}
                </Chip>
              </div>
              <p className="mt-2 max-w-2xl text-[17px] leading-relaxed text-ink-2">{product.tagline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <MakerLink maker={maker} />
                <Rating value={product.rating} count={product.reviewCount} />
                <BuildBadge method={product.buildMethod} />
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* ------------ Main column ------------ */}
        <div className="min-w-0 space-y-12">
          {/* Spatial screenshot strip */}
          <section aria-label={t("screens")} className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 [perspective:1600px] sm:mx-0 sm:px-0">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-56 shrink-0 snap-start sm:h-64 ${product.platforms[0] === "android" || product.platforms[0] === "ios" ? "w-32 sm:w-36" : "w-[78%] sm:w-[420px]"}`}>
                <ProductScreen hue={product.hue} platform={product.platforms[0]} kind={product.kinds[0]} seed={i * 5 + product.title.length} view={i} />
              </div>
            ))}
          </section>
          <p className="-mt-10 text-xs text-ink-muted">{t("drawnPreviews")}</p>

          {/* Stats */}
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
            {[
              [t("stat.downloads"), formatCount(product.downloads)],
              [t("stat.version"), product.version],
              [t("stat.size"), product.sizeMb ? t("sizeMb", { size: product.sizeMb < 1 ? product.sizeMb.toFixed(2) : product.sizeMb }) : t("storeListing")],
              [t("stat.updated"), formatDate(product.updated)],
            ].map(([k, v]) => (
              <div key={k} className="bg-surface px-4 py-3">
                <dt className="text-xs text-ink-muted">{k}</dt>
                <dd className="mt-0.5 font-display text-lg font-semibold text-ink tabular">{v}</dd>
              </div>
            ))}
          </dl>

          {idea && (
            <Link href={`/ideas/${idea.slug}`} className="group block rounded-lg border border-[color-mix(in_oklab,var(--accent-copper)_30%,var(--border))] bg-warning-bg p-5 transition-colors hover:border-copper">
              <p className="flex items-center gap-2 text-sm font-medium text-copper">
                <Lightbulb className="size-4" aria-hidden /> {t("builtForIdea")}
              </p>
              <p className="mt-1.5 font-display text-lg font-semibold text-ink">{idea.title}</p>
              <p className="mt-0.5 text-sm text-ink-2">
                {t("askedBy", { name: makers[idea.author].displayName, count: idea.votes })}
              </p>
              <BuildLine status={idea.status} size="sm" className="mt-4 max-w-md" />
            </Link>
          )}

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">{t("about")}</h2>
            <div className="mt-3 max-w-[68ch] space-y-4 text-[15px] leading-[1.7] text-ink-2">
              {product.description.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <Link key={tag} href={`/explore?q=${encodeURIComponent(tag)}`} className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-2 hover:border-line-strong hover:text-ink">
                  {tag}
                </Link>
              ))}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg elev-1 p-5">
              <h2 className="font-medium text-ink">{t("licence", { name: lic.name })}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{lic.plain}</p>
              {product.openSource && product.repoUrl && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-ink-2">
                  <GitBranch className="size-4 text-violet" aria-hidden /> {t("openSource")}
                </p>
              )}
            </div>
            <div className="rounded-lg elev-1 p-5">
              <h2 className="font-medium text-ink">{t("access")}</h2>
              {product.permissions.length ? (
                <ul className="mt-2 space-y-1.5 text-sm text-ink-2">
                  {product.permissions.map((p) => (
                    <li key={p} className="flex items-center gap-2">
                      <KeyRound className="size-3.5 text-ink-muted" aria-hidden /> {p}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-sm text-ink-2">{t("accessNothing")}</p>
              )}
            </div>
          </section>

          {/* Version history */}
          <section>
            <h2 className="font-display text-xl font-semibold text-ink">{t("versionHistory")}</h2>
            <ol className="relative mt-5 space-y-6 border-l border-line pl-6">
              {product.versions.map((v, i) => (
                <li key={v.version} className="relative">
                  <span className={`absolute -left-[31px] top-1 size-2.5 rounded-full ring-4 ring-bg ${i === 0 ? "bg-[var(--tint)]" : "bg-line-strong"}`} aria-hidden />
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-mono text-sm font-medium text-ink">v{v.version}</span>
                    <span className="text-xs text-ink-muted">{formatDate(v.date)}</span>
                    {i === 0 && <Chip tone="primary">{t("latest")}</Chip>}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{v.notes}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Reviews */}
          <section>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">{t("reviews")}</h2>
              <Rating value={product.rating} count={product.reviewCount} />
            </div>
            {product.id ? (
              <Suspense fallback={<Bone className="mt-4 h-40 w-full" />}>
                <ReviewsBlock productId={product.id} reviews={reviews} makers={makers} />
              </Suspense>
            ) : (
              <p className="mt-3 text-sm text-ink-2">{t("noReviews")}</p>
            )}
          </section>
        </div>

        {/* ------------ Side column ------------ */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl glass-strong lit-border p-5">
            {product.files?.some((f) => !f.scanned) && (
              <p className="mb-3 flex gap-2 rounded-[10px] bg-warning-bg px-3 py-2 text-xs leading-relaxed text-ink">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-copper" aria-hidden /> {t("notScannedWarning")}
              </p>
            )}
            {product.hosting === "hosted" ? (
              <>
                {product.files?.length ? (
                  <a href={`/api/download/${product.files[0].id}`} rel="nofollow" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[linear-gradient(180deg,var(--primary),var(--primary-active))] text-[15px] font-medium text-on-accent shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_22%,transparent),0_10px_28px_-10px_var(--primary-glow)]">
                    <Download className="size-[18px]" aria-hidden /> {t("download", { version: product.version })}
                  </a>
                ) : (
                <button type="button" disabled={USING_DEMO_DATA} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[linear-gradient(180deg,var(--primary),var(--primary-active))] text-[15px] font-medium text-on-accent shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_22%,transparent),0_10px_28px_-10px_var(--primary-glow)] disabled:cursor-not-allowed disabled:bg-none disabled:bg-disabled disabled:text-ink-muted disabled:shadow-none">
                  <Download className="size-[18px]" aria-hidden /> {t("download", { version: product.version })}
                </button>
                )}
                <p className="mt-2 text-center text-xs text-ink-muted">
                  {product.platforms.map((p) => L.platform[p]).join(", ")}
                  {product.sizeMb ? `, ${product.sizeMb} MB` : ""}
                </p>
                {product.files && product.files.length > 1 && (
                  <div className="mt-3 border-t border-line pt-3">
                    <p className="text-xs text-ink-muted">{t("otherFiles")}</p>
                    <ul className="mt-1 space-y-1 text-sm">
                      {product.files.slice(1).map((f) => (
                        <li key={f.id} className="flex items-center gap-2">
                          <a href={`/api/download/${f.id}`} rel="nofollow" className="min-w-0 flex-1 truncate text-primary-text hover:underline">
                            {f.name}
                          </a>
                          {!f.scanned && <span className="text-xs text-copper">{t("notScannedShort")}</span>}
                          <span className="text-xs text-ink-muted tabular">{f.sizeMb} MB</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <>
                {product.downloadUrl ? (
                  <a
                    href={product.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[linear-gradient(180deg,var(--primary),var(--primary-active))] text-[15px] font-medium text-on-accent shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_22%,transparent),0_10px_28px_-10px_var(--primary-glow)]"
                  >
                    <ExternalLink className="size-[18px]" aria-hidden /> {t("getFrom", { source })}
                  </a>
                ) : (
                  <button type="button" disabled className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-line-strong bg-surface text-[15px] font-medium text-ink disabled:cursor-not-allowed disabled:opacity-60">
                    <ExternalLink className="size-[18px]" aria-hidden /> {t("getFrom", { source })}
                  </button>
                )}
                <p className="mt-2 text-center text-xs text-ink-muted">{t("externalNote")}</p>
              </>
            )}
            {USING_DEMO_DATA && product.hosting === "hosted" && <p className="mt-3 rounded-[10px] bg-info-bg px-3 py-2 text-xs leading-relaxed text-info">{t("previewDownloads")}</p>}
          </div>

          {product.id && (
            <Suspense fallback={<Bone className="h-10 w-full" />}>
              <ProductViewerActions productId={product.id} maker={product.maker} />
            </Suspense>
          )}

          {/* Safety panel */}
          <section id="safety" aria-labelledby="safety-h" className="rounded-xl elev-2 p-5">
            <h2 id="safety-h" className="flex items-center gap-2 font-medium text-ink">
              <ShieldCheck className="size-[18px] text-emerald" aria-hidden /> {t("safetyChecks")}
            </h2>
            {product.files?.length && !product.files[0].scanned ? (
              <>
                <p className="mt-4 flex gap-2 rounded-lg bg-warning-bg px-3 py-2 text-sm leading-relaxed text-ink">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-copper" aria-hidden /> {t("notScannedWarning")}
                </p>
                <dl className="mt-4 text-sm">
                  <Row icon={UserCheck} k={t("review")} v={t("reviewModerator")} good />
                </dl>
              </>
            ) : product.files?.length ? (
              <>
                <dl className="mt-4 space-y-3 text-sm">
                  <Row icon={KeyRound} k={t("signature")} v={product.files[0].signer ? t("signedBy", { name: product.files[0].signer }) : t("notSigned")} good={Boolean(product.files[0].signer)} />
                  <Row icon={UserCheck} k={t("review")} v={product.files[0].review === "moderator" ? t("reviewModerator") : t("reviewAuto")} good />
                  <Row icon={Calendar} k={t("scanned")} v={formatDate(product.files[0].scannedAt)} />
                  <div>
                    <dt className="text-xs text-ink-muted">SHA-256</dt>
                    <dd className="mt-1">
                      <CopyHash hash={product.files[0].sha256} />
                    </dd>
                  </div>
                </dl>
                <h3 className="mt-4 text-xs text-ink-muted">{t("checkedBy")}</h3>
                <div className="mt-2">
                  <ScanResults rows={product.files[0].checks} />
                </div>
              </>
            ) : product.scan ? (
              <dl className="mt-4 space-y-3 text-sm">
                <Row icon={ScanLine} k={t("av")} v={product.scan.clamav === "clean" ? t("avClean") : product.scan.clamav} good={product.scan.clamav === "clean"} />
                <Row
                  icon={HardDrive}
                  k={t("hashLookup")}
                  v={product.scan.virustotal === "unknown" ? t("hashUnknown") : product.scan.virustotal.malicious === 0 ? t("hashClean") : t("hashFlagged", { count: product.scan.virustotal.malicious })}
                  good={product.scan.virustotal !== "unknown" && product.scan.virustotal.malicious === 0}
                />
                <Row icon={KeyRound} k={t("signature")} v={product.scan.signing} good={product.scan.signing.startsWith("Signed") || product.scan.signing.includes("same signer")} />
                <Row icon={UserCheck} k={t("review")} v={product.scan.review === "moderator" ? t("reviewModerator") : t("reviewAuto")} good />
                <Row icon={Calendar} k={t("scanned")} v={formatDate(product.scan.scannedAt)} />
                <div>
                  <dt className="text-xs text-ink-muted">SHA-256</dt>
                  <dd className="mt-1">
                    <CopyHash hash={product.scan.sha256} />
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-ink-2">{t("externalNotScanned", { source })}</p>
            )}
            <p className="mt-4 flex gap-2 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> {t("scanDisclaimer")}
            </p>
          </section>

          {hasAndroid && (
            <div className="flex gap-3 rounded-lg border border-line p-4 text-xs leading-relaxed text-ink-2">
              <AlertTriangle className="size-4 shrink-0 text-copper" aria-hidden />
              <p>{t("androidNote")}</p>
            </div>
          )}

          <div className="rounded-lg elev-1 p-4">
            <div className="flex items-center gap-3">
              <Avatar maker={maker} size={40} />
              <div className="min-w-0">
                <Link href={`/makers/${maker.username}`} className="font-medium text-ink hover:underline">
                  {maker.displayName}
                </Link>
                <div>
                  <TrustBadge level={maker.trustLevel} />
                </div>
              </div>
            </div>
            <p className="mt-3 text-sm text-ink-2">{maker.bio}</p>
          </div>

          {product.id ? (
            <div className="px-1">
              <Suspense fallback={null}>
                <ReportSlot targetType="product" targetId={product.id} next={`/products/${product.slug}`} label={t("report")} />
              </Suspense>
            </div>
          ) : (
            <Link href="/safety#report" className="inline-flex items-center gap-1.5 px-1 text-sm text-ink-muted hover:text-ruby">
              <Flag className="size-3.5" aria-hidden /> {t("report")}
            </Link>
          )}
        </aside>
      </div>

      {more.length > 1 && (
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
          <h2 className="mb-5 font-display text-xl font-semibold text-ink">{t("moreFrom", { name: maker.displayName })}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {more
              .filter((p) => p.slug !== product.slug)
              .slice(0, 4)
              .map((p) => (
                <ProductCard key={p.slug} product={p} maker={maker} />
              ))}
          </div>
        </section>
      )}
    </article>
  );
}

function Row({ icon: Icon, k, v, good }: { icon: typeof ScanLine; k: string; v: string; good?: boolean }) {
  return (
    <div className="flex gap-3">
      <Icon className={`mt-0.5 size-4 shrink-0 ${good ? "text-emerald" : "text-ink-muted"}`} aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-ink-muted">{k}</dt>
        <dd className="text-ink">{v}</dd>
      </div>
    </div>
  );
}
