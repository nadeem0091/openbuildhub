/**
 * Data access layer. Pages and components only call these functions.
 *
 * TODAY: reads the local demo data (src/lib/demo/data.ts).
 * PHASE 1–4: each function body is replaced with a Supabase query; the
 * signatures stay the same so no page has to change.
 */
import "server-only";
import { ideas, makers, products, reviews } from "@/lib/demo/data";
import type { Idea, IdeaStatus, Platform, Product } from "@/lib/types";
import type { KindKey } from "@/lib/labels";

export const USING_DEMO_DATA = true;

export async function getProducts(opts: { platform?: Platform; kind?: KindKey; q?: string; category?: string; sort?: "trending" | "new" | "rating" } = {}) {
  let list = [...products];
  if (opts.kind) list = list.filter((p) => p.kinds.includes(opts.kind!));
  if (opts.q) {
    const q = opts.q.toLowerCase();
    list = list.filter((p) => [p.title, p.tagline, p.category, ...p.tags].some((t) => t.toLowerCase().includes(q)));
  }
  if (opts.platform) list = list.filter((p) => p.platforms.includes(opts.platform!));
  if (opts.category) list = list.filter((p) => p.category === opts.category);
  switch (opts.sort) {
    case "new":
      list.sort((a, b) => b.updated.localeCompare(a.updated));
      break;
    case "rating":
      list.sort((a, b) => b.rating - a.rating);
      break;
    default:
      list.sort((a, b) => b.downloads - a.downloads);
  }
  return list;
}

export async function getProduct(slug: string) {
  return products.find((p) => p.slug === slug) ?? null;
}

export async function getMaker(username: string) {
  return makers.find((m) => m.username === username) ?? null;
}

export async function getMakers() {
  return [...makers].sort((a, b) => b.karma - a.karma);
}

export async function getMakerMap() {
  return Object.fromEntries(makers.map((m) => [m.username, m]));
}

export async function getIdeas(opts: { status?: IdeaStatus[]; sort?: "top" | "new" } = {}) {
  let list = [...ideas];
  if (opts.status?.length) list = list.filter((i) => opts.status!.includes(i.status));
  if (opts.sort === "new") list.sort((a, b) => b.created.localeCompare(a.created));
  else list.sort((a, b) => b.votes - a.votes);
  return list;
}

export async function getIdea(slug: string) {
  return ideas.find((i) => i.slug === slug) ?? null;
}

export async function getReviews(productSlug: string) {
  return reviews.filter((r) => r.product === productSlug);
}

export async function getProductsByMaker(username: string) {
  return products.filter((p) => p.maker === username);
}

export async function getIdeasByMaker(username: string) {
  return {
    posted: ideas.filter((i) => i.author === username),
    building: ideas.filter((i) => i.proposals.some((p) => p.selected && p.maker === username)),
  };
}

export async function getCategories() {
  const counts = new Map<string, number>();
  for (const p of products) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  return [...counts.entries()].map(([name, count]) => ({ name, count }));
}

/** Small index for the client-side command search. Phase 2 → Postgres full-text. */
export async function getSearchIndex() {
  return {
    products: products.map((p: Product) => ({ slug: p.slug, title: p.title, tagline: p.tagline, hue: p.hue, glyph: p.glyph, platforms: p.platforms })),
    ideas: ideas.map((i: Idea) => ({ slug: i.slug, title: i.title, status: i.status, votes: i.votes })),
    makers: makers.map((m) => ({ username: m.username, displayName: m.displayName, hue: m.hue, trustLevel: m.trustLevel })),
  };
}
export type SearchIndex = Awaited<ReturnType<typeof getSearchIndex>>;

/** For generateStaticParams. */
export async function getProductSlugs() {
  return products.map((p) => p.slug);
}
export async function getIdeaSlugs() {
  return ideas.map((i) => i.slug);
}
export async function getMakerUsernames() {
  return makers.map((m) => m.username);
}
/** Lightweight list for the duplicate-idea check on the new idea form. */
export async function getIdeaTitles() {
  return ideas.map((i) => ({ slug: i.slug, title: i.title, votes: i.votes, status: i.status }));
}

/**
 * Curated collections shown on Explore. Each is a rule over products, so new
 * software joins a collection automatically. Phase 2: same rules as SQL views.
 */
const collectionRules = {
  "from-ideas": { label: "Built from community ideas", blurb: "Someone asked, a maker built it.", test: (p: Product) => Boolean(p.forIdea) },
  offline: { label: "Works without internet", blurb: "For patchy connections and load-shedding.", test: (p: Product) => p.tags.includes("offline") || p.permissions.every((x) => !/^Internet$/.test(x)) },
  "open-source": { label: "Open source", blurb: "Read the code before you run it.", test: (p: Product) => p.openSource },
  "ai-built": { label: "Made with AI help", blurb: "Shipped by makers using AI tools, openly labelled.", test: (p: Product) => p.buildMethod !== "hand_coded" },
  urdu: { label: "Urdu support", blurb: "Interfaces, receipts and speech in Urdu.", test: (p: Product) => p.tags.some((t) => t.includes("urdu")) || /Urdu/.test(p.tagline) },
} as const;
export type CollectionKey = keyof typeof collectionRules;

export async function getCollections() {
  return (Object.keys(collectionRules) as CollectionKey[]).map((key) => {
    const r = collectionRules[key];
    const items = products.filter(r.test).sort((a, b) => b.downloads - a.downloads);
    return { key, label: r.label, blurb: r.blurb, count: items.length, glyphs: items.slice(0, 4).map((p) => ({ glyph: p.glyph, hue: p.hue, slug: p.slug })) };
  });
}

export async function getCollectionProducts(key: string) {
  const r = collectionRules[key as CollectionKey];
  return r ? { label: r.label, items: products.filter(r.test) } : null;
}
