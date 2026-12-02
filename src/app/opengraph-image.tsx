import { getTranslations } from "next-intl/server";
import { OG_SIZE, ogCard } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "OpenBuild Hub";

/** Default share image for every page that has no own one. */
export default async function Image() {
  const t = await getTranslations("og");
  return ogCard({ badge: t("free"), title: t("siteTitle"), text: t("tagline"), facts: [t("fact1"), t("fact2"), t("fact3")] });
}
