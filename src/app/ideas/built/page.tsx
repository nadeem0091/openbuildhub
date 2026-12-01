import Link from "next/link";
import type { Metadata } from "next";
import { ArrowUp } from "lucide-react";
import { getIdeas, getMakerMap, getProduct } from "@/lib/data";
import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { Avatar, ProductGlyph } from "@/components/ui/primitives";
import { formatCount, hueStyle } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("ideas");
  return { title: t("builtTitle"), description: t("builtMeta") };
}

export default async function BuiltPage() {
  const [list, makers] = await Promise.all([getIdeas({ status: ["completed"] }), getMakerMap()]);
  const t = await getTranslations("ideas");
  const rows = await Promise.all(list.map(async (i) => ({ idea: i, product: (await getProduct(i.builtProduct!))! })));

  return (
    <>
      <PageHeader title={t("builtTitle")} intro={t("builtIntro")} />
      <ol className="mx-auto max-w-5xl space-y-4 px-4 sm:px-6">
        {rows.map(({ idea, product }) => {
          const asker = makers[idea.author];
          const builder = makers[product.maker];
          return (
            <li key={idea.slug} style={hueStyle(product.hue)} className="tint group relative grid items-center gap-4 overflow-hidden rounded-xl elev-2 p-5 sm:grid-cols-[1fr_auto_1fr] sm:gap-6 sm:p-6">
              {/* the ask */}
              <div>
                <p className="flex items-center gap-2 text-xs text-ink-muted">
                  <Avatar maker={asker} size={20} /> {t("asked", { name: asker.displayName })}
                </p>
                <Link href={`/ideas/${idea.slug}`} className="mt-2 block font-display text-lg font-semibold leading-snug text-ink hover:underline">
                  {idea.title}
                </Link>
                <p className="mt-1 inline-flex items-center gap-1 text-sm text-copper tabular">
                  <ArrowUp className="size-3.5" aria-hidden /> {t("wanted", { count: idea.votes })}
                </p>
              </div>
              {/* the bridge */}
              <div aria-hidden className="hidden h-px w-24 bg-[linear-gradient(90deg,var(--accent-copper),var(--secondary),var(--accent-emerald))] sm:block" />
              {/* the result */}
              <Link href={`/products/${product.slug}`} className="flex items-center gap-4 rounded-lg border border-line bg-surface p-3 transition-colors hover:border-line-strong">
                <ProductGlyph glyph={product.glyph} hue={product.hue} size={52} />
                <div className="min-w-0">
                  <p className="font-display font-semibold text-ink">{product.title}</p>
                  <p className="text-xs text-ink-muted">
                    {t("builtBy", { name: builder.displayName, count: formatCount(product.downloads) })}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
