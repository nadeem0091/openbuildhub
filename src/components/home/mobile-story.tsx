import Link from "next/link";
import { ArrowUp, Download, Lightbulb, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Idea, Maker, Product } from "@/lib/types";
import { Avatar, ProductGlyph } from "@/components/ui/primitives";
import { formatCount } from "@/lib/utils";

/**
 * Phone version of the hero: the same three-layer story as <HeroStage>,
 * stacked as cards that recede upward (back = smaller, dimmer). No 3D
 * transforms or pointer effects, so it stays fast on low-end phones.
 */
export function MobileStory({ idea, product, author, builder }: { idea: Idea; product: Product; author: Maker; builder: Maker }) {
  const last = idea.updates.at(-1)!;
  const t = useTranslations("home");
  return (
    <div className="relative pt-2 lg:hidden" aria-label={t("storyAria")}>
      {/* back: the idea */}
      <div className="mx-6 origin-bottom scale-[0.92] rounded-lg glass p-3.5 opacity-80">
        <p className="flex items-center gap-1.5 text-[11px] font-medium text-copper">
          <Lightbulb className="size-3" aria-hidden /> {t("storyAsked", { name: author.displayName })}
        </p>
        <p className="mt-1 truncate text-sm font-medium text-ink">{idea.title}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-xs text-ink-2 tabular">
          <ArrowUp className="size-3 text-copper" aria-hidden /> {t("storyWant", { count: idea.votes })}
        </p>
      </div>
      {/* middle: the build */}
      <div className="relative mx-3 -mt-3 origin-bottom scale-[0.96] rounded-lg glass-strong p-3.5">
        <div className="flex items-center gap-2 text-xs">
          <Avatar maker={builder} size={20} />
          <span className="text-ink">{t("storyBuilt", { name: builder.displayName.split(" ")[0] })}</span>
          <span className="ml-auto font-display font-semibold text-violet tabular">{last.progress}%</span>
        </div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-muted">
          <div className="h-full rounded-full bg-[linear-gradient(90deg,var(--secondary),var(--primary))]" style={{ width: `${last.progress}%` }} />
        </div>
      </div>
      {/* front: the released software */}
      <Link href={`/products/${product.slug}`} className="relative -mt-2 block rounded-xl glass-strong lit-border p-4 shadow-[0_30px_60px_-30px_var(--glass-shadow),0_0_40px_-20px_var(--primary-glow)]">
        <div className="flex items-center gap-3">
          <ProductGlyph glyph={product.glyph} hue={product.hue} size={44} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-semibold text-ink">{product.title}</p>
            <p className="inline-flex items-center gap-1 text-xs text-emerald">
              <ShieldCheck className="size-3.5" aria-hidden /> {product.scan || product.files?.every((f) => f.scanned) ? t("storyScanned", { count: formatCount(product.downloads) }) : t("storyReleased", { count: formatCount(product.downloads) })}
            </p>
          </div>
          <span className="grid size-10 place-items-center rounded-[10px] bg-[linear-gradient(180deg,var(--primary),var(--primary-active))] text-on-accent" aria-hidden>
            <Download className="size-4" />
          </span>
        </div>
      </Link>
    </div>
  );
}
