import Link from "next/link";
import { Download, ExternalLink, Lightbulb, ShieldAlert, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLabels } from "@/i18n/labels";
import type { Maker, Product } from "@/lib/types";
import { cn, formatCount, hueStyle } from "@/lib/utils";
import { Avatar, ProductGlyph, Rating } from "@/components/ui/primitives";
import { PlatformIcons } from "@/components/platform-icon";
import { ProductScreen } from "@/components/product-screen";

function TrustLine({ product }: { product: Product }) {
  const t = useTranslations("common");
  const L = useLabels();
  if (product.hosting === "external")
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-ink-muted">
        <ExternalLink className="size-3" aria-hidden /> {product.linkKind ? L.linkKind[product.linkKind] : product.externalSource}
      </span>
    );
  if (product.files?.length && !product.files.every((f) => f.scanned))
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_oklab,var(--accent-copper)_40%,transparent)] bg-warning-bg px-2 py-0.5 text-[11px] font-medium text-copper">
        <ShieldAlert className="size-3" aria-hidden /> {t("notScanned")}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[color-mix(in_oklab,var(--accent-emerald)_40%,transparent)] bg-success-bg px-2 py-0.5 text-[11px] font-medium text-emerald">
      <ShieldCheck className="size-3" aria-hidden /> {t("scanned")}
    </span>
  );
}

/** Grid card: the drawn screen sits on a lit stage and lifts toward you on hover. */
export function ProductCard({ product, maker }: { product: Product; maker?: Maker }) {
  const t = useTranslations("common");
  return (
    <article className="group relative flex flex-col rounded-lg elev-1 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[inset_0_1px_0_var(--glass-highlight),0_24px_48px_-24px_var(--glass-shadow)]">
      <div
        style={hueStyle(product.hue)}
        className="tint relative h-40 overflow-hidden rounded-t-[17px] border-b border-line bg-[radial-gradient(120%_90%_at_50%_0%,var(--tint-soft),transparent_70%),var(--surface-muted)] [perspective:900px]"
      >
        <div className="absolute inset-x-6 top-5 bottom-[-28px] transition-transform duration-300 ease-[var(--ease-out-quint)] [transform:rotateX(8deg)] group-hover:[transform:rotateX(0deg)_translateY(-6px)] motion-reduce:transform-none">
          <ProductScreen hue={product.hue} platform={product.platforms[0]} kind={product.kinds[0]} seed={product.title.length} />
        </div>
        {product.forIdea && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full glass px-2 py-0.5 text-[11px] font-medium text-copper">
            <Lightbulb className="size-3" aria-hidden /> {t("builtFromIdea")}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <ProductGlyph glyph={product.glyph} hue={product.hue} size={40} />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[17px] font-semibold leading-tight tracking-[-0.01em] text-ink">
              <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:rounded-lg focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-focus">
                {product.title}
              </Link>
            </h3>
            <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-2">{product.tagline}</p>
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="flex min-w-0 items-center gap-2">
            {maker && <Avatar maker={maker} size={20} />}
            <Rating value={product.rating} className="text-[13px]" />
            <span className="inline-flex items-center gap-1 text-[13px] text-ink-muted tabular">
              <Download className="size-3" aria-hidden /> {formatCount(product.downloads)}
            </span>
          </div>
          <PlatformIcons platforms={product.platforms} />
        </div>
        <div className="flex items-center justify-between border-t border-line pt-3">
          <TrustLine product={product} />
          <span className="font-mono text-xs text-ink-muted">v{product.version}</span>
        </div>
      </div>
    </article>
  );
}

/** Dense row for the list layout. */
export function ProductRow({ product, maker }: { product: Product; maker?: Maker }) {
  return (
    <article className="group relative flex items-center gap-4 rounded-md px-3 py-3 transition-colors hover:bg-hover">
      <ProductGlyph glyph={product.glyph} hue={product.hue} size={44} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-display font-semibold text-ink">
          <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0 after:rounded-md">
            {product.title}
          </Link>
        </h3>
        <p className="truncate text-sm text-ink-2">{product.tagline}</p>
      </div>
      <span className="hidden w-36 truncate text-sm text-ink-muted sm:block">{maker?.displayName}</span>
      <PlatformIcons platforms={product.platforms} className="hidden w-20 md:inline-flex" />
      <Rating value={product.rating} className="w-12 justify-end" />
      <span className="hidden w-20 text-right text-sm text-ink-muted tabular sm:block">{formatCount(product.downloads)}</span>
      <span className="hidden w-40 justify-end lg:flex">
        <TrustLine product={product} />
      </span>
    </article>
  );
}

/** Large spatial card for the featured layout and the home page. */
export function ProductFeature({ product, maker, className }: { product: Product; maker?: Maker; className?: string }) {
  const t = useTranslations("common");
  return (
    <article
      style={hueStyle(product.hue)}
      className={cn(
        "tint group relative grid overflow-hidden rounded-xl elev-2 sm:grid-cols-[1fr_1.1fr]",
        "bg-[radial-gradient(90%_120%_at_100%_0%,var(--tint-soft),transparent_60%),var(--surface-elevated)]",
        className,
      )}
    >
      <div className="relative z-10 flex flex-col gap-4 p-6 sm:p-8">
        <ProductGlyph glyph={product.glyph} hue={product.hue} size={56} />
        <div>
          <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
            <Link href={`/products/${product.slug}`} className="after:absolute after:inset-0">
              {product.title}
            </Link>
          </h3>
          <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-ink-2">{product.tagline}</p>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2">
          <Rating value={product.rating} count={product.reviewCount} />
          <span className="text-sm text-ink-muted tabular">{t("downloads", { count: formatCount(product.downloads) })}</span>
        </div>
        <p className="flex items-center gap-3 text-sm text-ink-muted">
          {maker && <span>{t("byMaker", { name: maker.displayName })}</span>}
          <PlatformIcons platforms={product.platforms} />
        </p>
      </div>
      <div className="relative hidden min-h-64 [perspective:1200px] sm:block">
        <div className="absolute inset-y-8 left-4 right-[-40px] transition-transform duration-500 ease-[var(--ease-out-quint)] [transform:rotateY(-14deg)_rotateX(6deg)] group-hover:[transform:rotateY(-6deg)_rotateX(2deg)] motion-reduce:transform-none">
          <ProductScreen hue={product.hue} platform={product.platforms[0]} kind={product.kinds[0]} seed={product.reviewCount} />
        </div>
      </div>
    </article>
  );
}
