import type { MetadataRoute } from "next";
import { env } from "@/lib/env";
import { getIdeas, getMakers, getProducts } from "@/lib/data";

/** Every public page search engines (and AI crawlers, per the owner's choice) may list. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env.siteUrl.replace(/\/$/, "");
  const [products, ideas, makers] = await Promise.all([getProducts({ sort: "new" }), getIdeas({ sort: "new" }), getMakers()]);
  const fixed = ["", "/explore", "/ideas", "/ideas/building", "/ideas/built", "/makers", "/safety", "/terms", "/privacy", "/copyright"].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: "daily" as const,
    priority: p === "" ? 1 : 0.6,
  }));
  return [
    ...fixed,
    ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updated, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...ideas.map((i) => ({ url: `${base}/ideas/${i.slug}`, lastModified: i.created, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...makers.map((m) => ({ url: `${base}/makers/${m.username}`, changeFrequency: "weekly" as const, priority: 0.4 })),
  ];
}
