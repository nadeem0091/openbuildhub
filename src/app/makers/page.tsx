import Link from "next/link";
import type { Metadata } from "next";
import { getMakers, getProducts } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { Avatar, ProductGlyph, TrustBadge } from "@/components/ui/primitives";
import { formatCount } from "@/lib/utils";

export const metadata: Metadata = { title: "Makers", description: "The people publishing free software and building community ideas." };

export default async function MakersPage() {
  const [makers, products] = await Promise.all([getMakers(), getProducts()]);
  return (
    <>
      <PageHeader title="Makers" intro="Developers, students, designers and AI builders publishing free software, often for someone who asked for it." />
      <div className="mx-auto grid max-w-7xl gap-4 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
        {makers.map((m) => {
          const theirs = products.filter((p) => p.maker === m.username);
          return (
            <Link key={m.username} href={`/makers/${m.username}`} className="group rounded-xl elev-1 p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong">
              <div className="flex items-center gap-4">
                <Avatar maker={m} size={52} />
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold text-ink">{m.displayName}</p>
                  <TrustBadge level={m.trustLevel} />
                </div>
              </div>
              <p className="mt-4 line-clamp-2 text-sm leading-relaxed text-ink-2">{m.bio}</p>
              <div className="mt-5 flex items-center justify-between">
                <div className="flex -space-x-2">
                  {theirs.slice(0, 4).map((p) => (
                    <ProductGlyph key={p.slug} glyph={p.glyph} hue={p.hue} size={30} className="ring-2 ring-surface" />
                  ))}
                </div>
                <p className="text-xs text-ink-muted tabular">
                  {theirs.length} published, {formatCount(m.karma)} karma
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
