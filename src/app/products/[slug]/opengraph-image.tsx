import { getTranslations } from "next-intl/server";
import { getProduct } from "@/lib/data";
import { getLabels } from "@/i18n/labels-server";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "OpenBuild Hub";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, t, L] = await Promise.all([getProduct(slug), getTranslations("og"), getLabels()]);
  if (!p) return ogCard({ badge: t("software"), title: "OpenBuild Hub", text: t("tagline"), facts: [] });
  return ogCard({
    badge: t("free"),
    title: p.title,
    text: p.tagline,
    mark: p.glyph,
    hue: p.hue,
    facts: [p.platforms.map((x) => L.platform[x]).join(" · "), p.version ? `v${p.version}` : "", p.reviewCount ? t("rating", { rating: p.rating.toFixed(1) }) : ""],
  });
}
