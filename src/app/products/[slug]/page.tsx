import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AlertTriangle, Calendar, Download, ExternalLink, Flag, GitBranch, HardDrive, Info, KeyRound, Lightbulb, ScanLine, ShieldCheck, UserCheck } from "lucide-react";
import { getIdea, getMakerMap, getProduct, getProductSlugs, getProductsByMaker, getReviews, USING_DEMO_DATA } from "@/lib/data";
import { licenseLabel, platformLabel } from "@/lib/labels";
import { Avatar, BuildBadge, Chip, MakerLink, ProductGlyph, Rating, TrustBadge } from "@/components/ui/primitives";
import { ProductScreen } from "@/components/product-screen";
import { ProductCard } from "@/components/product-card";
import { BuildLine } from "@/components/build-line";
import { CopyHash } from "@/components/copy-hash";
import { formatCount, formatDate, hueStyle } from "@/lib/utils";

export async function generateStaticParams() {
  return (await getProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProduct(slug);
  return p ? { title: p.title, description: p.tagline } : {};
}

export default async function ProductPage(props: PageProps<"/products/[slug]">) {
  const { slug } = await props.params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const [makers, reviews, idea, more] = await Promise.all([getMakerMap(), getReviews(slug), product.forIdea ? getIdea(product.forIdea) : null, getProductsByMaker(product.maker)]);
  const maker = makers[product.maker];
  const lic = licenseLabel[product.license];
  const hasAndroid = product.platforms.includes("android");

  return (
    <article style={hueStyle(product.hue)} className="tint">
      {/* ------------ Header band ------------ */}
      <header className="relative -mt-[72px] overflow-hidden pt-[72px]">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(70rem_30rem_at_20%_-10%,var(--tint-soft),transparent_70%)]" />
        <div className="relative mx-auto max-w-7xl px-4 pb-6 pt-8 sm:px-6 sm:pt-12">
          <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-muted">
            <Link href="/explore" className="hover:text-ink">
              Explore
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
                  Free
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
          <section aria-label="Screens" className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 [perspective:1600px] sm:mx-0 sm:px-0">
            {[0, 1, 2].map((i) => (
              <div key={i} className={`h-56 shrink-0 snap-start sm:h-64 ${product.platforms[0] === "android" || product.platforms[0] === "ios" ? "w-32 sm:w-36" : "w-[78%] sm:w-[420px]"}`}>
                <ProductScreen hue={product.hue} platform={product.platforms[0]} kind={product.kinds[0]} seed={i * 5 + product.title.length} view={i} />
              </div>
            ))}
          </section>
          {USING_DEMO_DATA && <p className="-mt-10 text-xs text-ink-muted">Drawn previews. Real screenshots arrive with the publishing flow.</p>}

          {/* Stats */}
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
            {[
              ["Downloads", formatCount(product.downloads)],
              ["Version", product.version],
              ["Size", product.sizeMb ? `${product.sizeMb < 1 ? product.sizeMb.toFixed(2) : product.sizeMb} MB` : "Store listing"],
              ["Updated", formatDate(product.updated)],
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
                <Lightbulb className="size-4" aria-hidden /> Built for an idea from the community
              </p>
              <p className="mt-1.5 font-display text-lg font-semibold text-ink">{idea.title}</p>
              <p className="mt-0.5 text-sm text-ink-2">
                Asked for by {makers[idea.author].displayName}, upvoted by {idea.votes} people.
              </p>
              <BuildLine status={idea.status} size="sm" className="mt-4 max-w-md" />
            </Link>
          )}

          <section>
            <h2 className="font-display text-xl font-semibold text-ink">About</h2>
            <div className="mt-3 max-w-[68ch] space-y-4 text-[15px] leading-[1.7] text-ink-2">
              {product.description.split("\n\n").map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {product.tags.map((t) => (
                <Link key={t} href={`/explore?q=${encodeURIComponent(t)}`} className="rounded-full border border-line px-2.5 py-1 text-xs text-ink-2 hover:border-line-strong hover:text-ink">
                  {t}
                </Link>
              ))}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg elev-1 p-5">
              <h2 className="font-medium text-ink">Licence: {lic.name}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{lic.plain}</p>
              {product.openSource && product.repoUrl && (
                <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-ink-2">
                  <GitBranch className="size-4 text-violet" aria-hidden /> Open source
                </p>
              )}
            </div>
            <div className="rounded-lg elev-1 p-5">
              <h2 className="font-medium text-ink">What it can access</h2>
              {product.permissions.length ? (
                <ul className="mt-2 space-y-1.5 text-sm text-ink-2">
                  {product.permissions.map((p) => (
                    <li key={p} className="flex items-center gap-2">
                      <KeyRound className="size-3.5 text-ink-muted" aria-hidden /> {p}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-sm text-ink-2">Nothing. It’s a set of files you open yourself.</p>
              )}
            </div>
          </section>

          {/* Version history */}
          <section>
            <h2 className="font-display text-xl font-semibold text-ink">Version history</h2>
            <ol className="relative mt-5 space-y-6 border-l border-line pl-6">
              {product.versions.map((v, i) => (
                <li key={v.version} className="relative">
                  <span className={`absolute -left-[31px] top-1 size-2.5 rounded-full ring-4 ring-bg ${i === 0 ? "bg-[var(--tint)]" : "bg-line-strong"}`} aria-hidden />
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <span className="font-mono text-sm font-medium text-ink">v{v.version}</span>
                    <span className="text-xs text-ink-muted">{formatDate(v.date)}</span>
                    {i === 0 && <Chip tone="primary">Latest</Chip>}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-ink-2">{v.notes}</p>
                </li>
              ))}
            </ol>
          </section>

          {/* Reviews */}
          <section>
            <div className="flex items-end justify-between">
              <h2 className="font-display text-xl font-semibold text-ink">Reviews</h2>
              <Rating value={product.rating} count={product.reviewCount} />
            </div>
            {reviews.length ? (
              <ul className="mt-4 space-y-3">
                {reviews.map((r) => {
                  const a = makers[r.author];
                  return (
                    <li key={r.author + r.date} className="rounded-lg elev-1 p-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar maker={a} size={28} />
                        <span className="text-sm font-medium text-ink">{a.displayName}</span>
                        <Rating value={r.rating} className="ml-auto" />
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-ink-2">{r.body}</p>
                      <p className="mt-2 text-xs text-ink-muted">
                        {formatDate(r.date)}. {r.helpful} people found this helpful.
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink-2">No written reviews yet. Downloaded it? Your review helps the next person decide.</p>
            )}
          </section>
        </div>

        {/* ------------ Side column ------------ */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl glass-strong lit-border p-5">
            {product.hosting === "hosted" ? (
              <>
                <button type="button" disabled={USING_DEMO_DATA} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[linear-gradient(180deg,var(--primary),var(--primary-active))] text-[15px] font-medium text-on-accent shadow-[inset_0_1px_0_color-mix(in_oklab,var(--c-arctic-white)_22%,transparent),0_10px_28px_-10px_var(--primary-glow)] disabled:cursor-not-allowed disabled:bg-none disabled:bg-disabled disabled:text-ink-muted disabled:shadow-none">
                  <Download className="size-[18px]" aria-hidden /> Download v{product.version}
                </button>
                <p className="mt-2 text-center text-xs text-ink-muted">
                  {product.platforms.map((p) => platformLabel[p]).join(", ")}
                  {product.sizeMb ? `, ${product.sizeMb} MB` : ""}
                </p>
              </>
            ) : (
              <>
                <button type="button" disabled={USING_DEMO_DATA} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md border border-line-strong bg-surface text-[15px] font-medium text-ink disabled:cursor-not-allowed disabled:opacity-60">
                  <ExternalLink className="size-[18px]" aria-hidden /> Get it from {product.externalSource}
                </button>
                <p className="mt-2 text-center text-xs text-ink-muted">External download. Not hosted or scanned by OpenBuild Hub.</p>
              </>
            )}
            {USING_DEMO_DATA && <p className="mt-3 rounded-[10px] bg-info-bg px-3 py-2 text-xs leading-relaxed text-info">Preview build: downloads switch on when the file pipeline is connected (Phase 3).</p>}
          </div>

          {/* Safety panel */}
          <section id="safety" aria-labelledby="safety-h" className="rounded-xl elev-2 p-5">
            <h2 id="safety-h" className="flex items-center gap-2 font-medium text-ink">
              <ShieldCheck className="size-[18px] text-emerald" aria-hidden /> Safety checks
            </h2>
            {product.scan ? (
              <dl className="mt-4 space-y-3 text-sm">
                <Row icon={ScanLine} k="Antivirus (ClamAV)" v={product.scan.clamav === "clean" ? "No threats found" : product.scan.clamav} good={product.scan.clamav === "clean"} />
                <Row
                  icon={HardDrive}
                  k="VirusTotal hash lookup"
                  v={product.scan.virustotal === "unknown" ? "Not known yet" : `${product.scan.virustotal.malicious} of ${product.scan.virustotal.engines} engines flagged it`}
                  good={product.scan.virustotal !== "unknown" && product.scan.virustotal.malicious === 0}
                />
                <Row icon={KeyRound} k="Signature" v={product.scan.signing} good={product.scan.signing.startsWith("Signed") || product.scan.signing.includes("same signer")} />
                <Row icon={UserCheck} k="Review" v={product.scan.review === "moderator" ? "Checked by a moderator" : "Auto-approved (trusted maker)"} good />
                <Row icon={Calendar} k="Scanned" v={formatDate(product.scan.scannedAt)} />
                <div>
                  <dt className="text-xs text-ink-muted">SHA-256</dt>
                  <dd className="mt-1">
                    <CopyHash hash={product.scan.sha256} />
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-ink-2">This software is downloaded from {product.externalSource}, so OpenBuild Hub has not scanned the file. Check the source before installing.</p>
            )}
            <p className="mt-4 flex gap-2 border-t border-line pt-3 text-xs leading-relaxed text-ink-muted">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Scanning reduces risk but cannot guarantee safety. Software is provided by its maker.
            </p>
          </section>

          {hasAndroid && (
            <div className="flex gap-3 rounded-lg border border-line p-4 text-xs leading-relaxed text-ink-2">
              <AlertTriangle className="size-4 shrink-0 text-copper" aria-hidden />
              <p>Google is rolling out developer verification for Android apps installed outside Google Play. If Android warns you, check that the maker has registered this app.</p>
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

          <Link href="/safety#report" className="inline-flex items-center gap-1.5 px-1 text-sm text-ink-muted hover:text-ruby">
            <Flag className="size-3.5" aria-hidden /> Report a problem with this software
          </Link>
        </aside>
      </div>

      {more.length > 1 && (
        <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
          <h2 className="mb-5 font-display text-xl font-semibold text-ink">More from {maker.displayName}</h2>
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
