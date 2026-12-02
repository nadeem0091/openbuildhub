import { getTranslations } from "next-intl/server";
import { getIdea } from "@/lib/data";
import { getLabels } from "@/i18n/labels-server";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "OpenBuild Hub idea";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [i, t, L] = await Promise.all([getIdea(slug), getTranslations("og"), getLabels()]);
  if (!i) return ogCard({ badge: t("idea"), title: "OpenBuild Hub", text: t("tagline"), facts: [] });
  return ogCard({
    badge: L.status[i.status],
    title: i.title,
    text: i.problem,
    facts: [t("wanted", { count: i.votes }), t("proposals", { count: i.proposals.length }), i.platforms.map((x) => L.platform[x]).join(" · ")],
  });
}
