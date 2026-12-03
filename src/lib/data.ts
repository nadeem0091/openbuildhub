/**
 * Data access layer. Pages and components only call these functions.
 *
 * Software, makers and reviews: Supabase (Phase 2), read with the signed-out
 * public client and cached ("use cache", tag "catalog"). Server actions that
 * change the catalogue call updateTag("catalog") so pages refresh at once.
 * Ideas: still the fictional sample data until Phase 4.
 * If Supabase isn't configured, everything falls back to the sample data.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ideas, makers as demoMakers, products as demoProducts, reviews as demoReviews } from "@/lib/demo/data";
import { publicClient } from "@/lib/supabase/public";
import { isSupabaseConfigured } from "@/lib/env";
import type { BuildMethod, HostedFile, Idea, IdeaComment, IdeaStatus, LicenseType, LinkKind, Maker, Platform, Product, Review, TrustLevel } from "@/lib/types";
import type { KindKey } from "@/lib/labels";

/**
 * Shows the "fictional sample data" notes. True on the laptop (seed data: set NEXT_PUBLIC_SAMPLE_DATA=true
 * in .env.local) or when no database is connected. False on the live site, where everything is real.
 */
export const USING_DEMO_DATA = !isSupabaseConfigured || process.env.NEXT_PUBLIC_SAMPLE_DATA === "true";
export const CATALOG_TAG = "catalog";

// ---------------------------------------------------------------------
// Row → UI shape
// ---------------------------------------------------------------------
type FileRow = {
  id: string; original_filename: string; size_bytes: number | null; declared_size: number; sha256: string | null; signer_name: string | null;
  scanned_at: string | null; scan_status: string; approval_source: string | null; created_at: string; file_scan_results: { scanner: string; verdict: string; details: unknown }[];
};
type VersionRow = { version: string; release_notes: string; published_at: string | null; status: string; external_links: { kind: LinkKind; url: string }[]; product_files?: FileRow[] };
type ProductRow = {
  id: string; slug: string; title: string; tagline: string; description: string; kinds: KindKey[]; platforms: Platform[];
  license_type: LicenseType | null; build_method: BuildMethod | null; is_open_source: boolean; repo_url: string | null;
  permissions: string[]; tag_list: string[]; hue: number; glyph: string; rating_avg: number; review_count: number;
  download_count: number; published_at: string | null; created_at: string; updated_at: string; status: string;
  owner: { username: string } | null; category: { slug: string; name: string } | null; built_for?: { slug: string }[]; product_versions?: VersionRow[];
};

const PRODUCT_SELECT =
  "id, slug, title, tagline, description, kinds, platforms, license_type, build_method, is_open_source, repo_url, permissions, tag_list, hue, glyph, rating_avg, review_count, download_count, published_at, created_at, updated_at, status, owner:profiles!products_owner_id_fkey(username), category:categories(slug, name), built_for:ideas!ideas_completed_product_id_fkey(slug), product_versions(version, release_notes, published_at, status, external_links(kind, url), product_files(id, original_filename, size_bytes, declared_size, sha256, signer_name, scanned_at, scan_status, approval_source, created_at, file_scan_results(scanner, verdict, details)))";

const day = (iso: string | null | undefined) => (iso ?? new Date().toISOString()).slice(0, 10);

function toProduct(r: ProductRow): Product {
  const versions = (r.product_versions ?? [])
    .filter((v) => v.status === "published")
    .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""));
  const link = versions[0]?.external_links?.[0];
  // public reads only ever see approved files (Row Level Security)
  const files: HostedFile[] = [...(versions[0]?.product_files ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((f) => ({
      id: f.id,
      name: f.original_filename,
      sizeMb: Math.round(((f.size_bytes ?? f.declared_size) / 1048576) * 100) / 100,
      sha256: f.sha256 ?? "",
      scannedAt: f.scanned_at ? day(f.scanned_at) : "",
      scanned: f.scan_status === "clean" || f.scan_status === "suspicious",
      signer: f.signer_name,
      review: f.approval_source === "moderator" ? "moderator" : "auto",
      checks: (f.file_scan_results ?? []).map((c) => ({ scanner: c.scanner, verdict: c.verdict, details: (c.details ?? {}) as Record<string, unknown> })),
    }));
  return {
    id: r.id,
    slug: r.slug,
    kinds: r.kinds,
    title: r.title,
    tagline: r.tagline,
    description: r.description,
    category: r.category?.name ?? "",
    categorySlug: r.category?.slug,
    platforms: r.platforms,
    maker: r.owner?.username ?? "",
    rating: Number(r.rating_avg),
    reviewCount: r.review_count,
    downloads: r.download_count,
    version: versions[0]?.version ?? "",
    released: day(r.published_at ?? r.created_at),
    updated: day(r.updated_at),
    license: r.license_type ?? "custom",
    buildMethod: r.build_method ?? "hand_coded",
    openSource: r.is_open_source,
    repoUrl: r.repo_url ?? undefined,
    tags: r.tag_list,
    permissions: r.permissions,
    hue: r.hue,
    glyph: r.glyph,
    hosting: files.length ? "hosted" : "external",
    sizeMb: files[0]?.sizeMb,
    files: files.length ? files : undefined,
    linkKind: link?.kind,
    downloadUrl: link?.url,
    versions: versions.map((v) => ({ version: v.version, date: day(v.published_at), notes: v.release_notes })),
    forIdea: r.built_for?.[0]?.slug,
  };
}

type ProfileRow = { id: string; username: string; display_name: string; bio: string | null; location_text: string | null; skills: string[]; karma: number; trust_level: TrustLevel; created_at: string; support_url: string | null };
const PROFILE_SELECT = "id, username, display_name, bio, location_text, skills, karma, trust_level, created_at, support_url";

/** Stable avatar tint from the username (same idea as product logos). */
function hueFor(text: string) {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

function toMaker(p: ProfileRow, followers = 0): Maker {
  const demo = demoMakers.find((m) => m.username === p.username);
  return {
    username: p.username,
    displayName: p.display_name,
    bio: p.bio ?? "",
    location: p.location_text ?? "",
    skills: p.skills,
    karma: p.karma,
    trustLevel: p.trust_level,
    hue: demo?.hue ?? hueFor(p.username),
    joined: day(p.created_at),
    followers,
    supportUrl: p.support_url ?? undefined,
  };
}

// ---------------------------------------------------------------------
// Software
// ---------------------------------------------------------------------
async function allPublished(): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return demoProducts;
  const { data, error } = await db.from("products").select(PRODUCT_SELECT).eq("status", "published").order("download_count", { ascending: false }).limit(500);
  if (error) throw new Error(`Could not load software: ${error.message}`);
  return (data as unknown as ProductRow[]).map(toProduct);
}

function sortProducts(list: Product[], sort?: "trending" | "new" | "rating") {
  const out = [...list];
  if (sort === "new") out.sort((a, b) => b.updated.localeCompare(a.updated));
  else if (sort === "rating") out.sort((a, b) => b.rating - a.rating);
  else out.sort((a, b) => b.downloads - a.downloads);
  return out;
}

export async function getProducts(opts: { platform?: Platform; kind?: KindKey; q?: string; category?: string; sort?: "trending" | "new" | "rating" } = {}) {
  if (opts.q?.trim() && isSupabaseConfigured) return searchProducts(opts.q.trim(), opts.kind ?? null, opts.platform ?? null, opts.sort ?? "trending");
  let list = await allPublished();
  if (opts.kind) list = list.filter((p) => p.kinds.includes(opts.kind!));
  if (opts.platform) list = list.filter((p) => p.platforms.includes(opts.platform!));
  if (opts.category) list = list.filter((p) => p.categorySlug === opts.category || p.category === opts.category);
  if (opts.q?.trim()) {
    const q = opts.q.toLowerCase();
    list = list.filter((p) => [p.title, p.tagline, p.category, ...p.tags].some((t) => t.toLowerCase().includes(q)));
  }
  return sortProducts(list, opts.sort);
}

/** Full-text + fuzzy search in Postgres (search_products), ranked by relevance. */
async function searchProducts(q: string, kind: string | null, platform: string | null, sort: string): Promise<Product[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient()!;
  const { data: hits, error } = await db.rpc("search_products", { q, kind: kind ?? undefined, platform: platform ?? undefined, sort, lim: 60, off: 0 });
  if (error) throw new Error(`Search failed: ${error.message}`);
  const order = (hits as { id: string }[]).map((h) => h.id);
  if (!order.length) return [];
  const all = await allPublished();
  return order.map((id) => all.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return demoProducts.find((p) => p.slug === slug) ?? null;
  const { data, error } = await db.from("products").select(PRODUCT_SELECT).eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) throw new Error(`Could not load software: ${error.message}`);
  return data ? toProduct(data as unknown as ProductRow) : null;
}

export async function getProductsByMaker(username: string) {
  return (await allPublished()).filter((p) => p.maker === username);
}

export async function getProductSlugs() {
  return (await allPublished()).map((p) => p.slug);
}

export async function getReviews(productSlug: string): Promise<Review[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return demoReviews.filter((r) => r.product === productSlug);
  const { data, error } = await db
    .from("reviews")
    .select("id, rating, body, helpful_count, created_at, author:profiles!reviews_author_id_fkey(username), product:products!inner(slug)")
    .eq("product.slug", productSlug)
    .eq("status", "visible")
    .order("helpful_count", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(`Could not load reviews: ${error.message}`);
  type Row = { id: string; rating: number; body: string; helpful_count: number; created_at: string; author: { username: string } | null };
  return (data as unknown as Row[]).map((r) => ({ id: r.id, product: productSlug, author: r.author?.username ?? "", rating: r.rating, date: day(r.created_at), body: r.body, helpful: r.helpful_count }));
}

export async function getCategories() {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) {
    const counts = new Map<string, number>();
    for (const p of demoProducts) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return [...counts.entries()].map(([name, count]) => ({ slug: name.toLowerCase(), name, count }));
  }
  const { data, error } = await db.from("categories").select("id, slug, name").order("position");
  if (error) throw new Error(`Could not load categories: ${error.message}`);
  const published = await allPublished();
  return (data ?? []).map((c) => ({ id: c.id as string, slug: c.slug as string, name: c.name as string, count: published.filter((p) => p.categorySlug === c.slug).length }));
}

// ---------------------------------------------------------------------
// Makers
// ---------------------------------------------------------------------
async function allMakers(): Promise<Maker[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return demoMakers;
  const [{ data: profiles, error }, { data: stats }] = await Promise.all([
    db.from("profiles").select(PROFILE_SELECT).order("karma", { ascending: false }).limit(500),
    db.from("profile_stats").select("id, followers"),
  ]);
  if (error) throw new Error(`Could not load makers: ${error.message}`);
  const followers = new Map((stats ?? []).map((s) => [s.id as string, Number(s.followers)]));
  return (profiles as ProfileRow[]).map((p) => toMaker(p, followers.get(p.id) ?? 0));
}

export async function getMakers() {
  return [...(await allMakers())].sort((a, b) => b.karma - a.karma);
}

export async function getMaker(username: string) {
  return (await allMakers()).find((m) => m.username === username) ?? null;
}

/**
 * username → maker. Sample makers fill any gaps so the sample ideas (Phase 4)
 * still render on a database that doesn't contain them.
 */
export async function getMakerMap(): Promise<Record<string, Maker>> {
  const real = await allMakers();
  return { ...Object.fromEntries(demoMakers.map((m) => [m.username, m])), ...Object.fromEntries(real.map((m) => [m.username, m])) };
}

export async function getMakerUsernames() {
  return (await allMakers()).map((m) => m.username);
}

// ---------------------------------------------------------------------
// Ideas (Phase 4): Supabase, signed-out cached reads; sample data if not configured
// ---------------------------------------------------------------------
type IdeaRow = {
  id: string; slug: string; title: string; problem: string; wants: string; must_have: string[]; nice_to_have: string[];
  platforms: Platform[]; audience: string; wants_to_help: boolean; status: IdeaStatus; upvote_count: number; comment_count: number;
  selection_expires_at: string | null; closed_reason: string | null; created_at: string;
  creator: { username: string } | null;
  completed: { slug: string; status: string } | null;
  merged: { slug: string } | null;
  idea_proposals: { id: string; approach: string; stack: string; estimate: string; past_work_url: string | null; status: string; created_at: string; maker: { username: string } | null }[];
  idea_updates: { body: string; progress: number; beta_url: string | null; created_at: string }[];
  idea_solutions: { product: { slug: string; status: string } | null }[];
};
const IDEA_SELECT =
  "id, slug, title, problem, wants, must_have, nice_to_have, platforms, audience, wants_to_help, status, upvote_count, comment_count, selection_expires_at, closed_reason, created_at, creator:profiles!ideas_creator_id_fkey(username), completed:products!ideas_completed_product_id_fkey(slug, status), merged:merged_into_id(slug), idea_proposals!idea_proposals_idea_id_fkey(id, approach, stack, estimate, past_work_url, status, created_at, maker:profiles!idea_proposals_maker_id_fkey(username)), idea_updates(body, progress, beta_url, created_at), idea_solutions(product:products(slug, status))";

function toIdea(r: IdeaRow): Idea {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    problem: r.problem,
    wants: r.wants,
    mustHave: r.must_have,
    niceToHave: r.nice_to_have,
    platforms: r.platforms,
    audience: r.audience,
    author: r.creator?.username ?? "",
    votes: r.upvote_count,
    comments: r.comment_count,
    status: r.status,
    created: day(r.created_at),
    wantsToHelp: r.wants_to_help,
    proposals: (r.idea_proposals ?? [])
      .filter((p) => p.status !== "withdrawn" && p.status !== "hidden")
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((p) => ({ id: p.id, maker: p.maker?.username ?? "", approach: p.approach, stack: p.stack, estimate: p.estimate, pastWorkUrl: p.past_work_url ?? undefined, date: day(p.created_at), selected: p.status === "selected" })),
    updates: [...(r.idea_updates ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((u) => ({ date: day(u.created_at), progress: u.progress, text: u.body, betaUrl: u.beta_url ?? undefined })),
    builtProduct: r.completed?.status === "published" ? r.completed.slug : undefined,
    solutions: (r.idea_solutions ?? []).filter((x) => x.product?.status === "published").map((x) => x.product!.slug),
    releaseBy: r.selection_expires_at ? day(r.selection_expires_at) : undefined,
    closedReason: r.closed_reason ?? undefined,
    mergedInto: r.merged?.slug,
  };
}

async function allIdeas(): Promise<Idea[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return ideas;
  const { data, error } = await db.from("ideas").select(IDEA_SELECT).eq("visibility", "public").order("upvote_count", { ascending: false }).limit(500);
  if (error) throw new Error(`Could not load ideas: ${error.message}`);
  return (data as unknown as IdeaRow[]).map(toIdea);
}

export async function getIdeas(opts: { status?: IdeaStatus[]; sort?: "top" | "new" } = {}) {
  let list = (await allIdeas()).filter((i) => !["closed", "cancelled"].includes(i.status));
  if (opts.status?.length) list = list.filter((i) => opts.status!.includes(i.status));
  if (opts.sort === "new") list.sort((a, b) => b.created.localeCompare(a.created));
  else list.sort((a, b) => b.votes - a.votes);
  return list;
}

/** One idea by its address (unlisted ideas too: they are reachable by link). */
export async function getIdea(slug: string): Promise<Idea | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return ideas.find((i) => i.slug === slug) ?? null;
  const { data, error } = await db.from("ideas").select(IDEA_SELECT).eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Could not load the idea: ${error.message}`); // not "not found": errors must not be cached
  return data ? toIdea(data as unknown as IdeaRow) : null;
}

export async function getIdeaComments(ideaId: string): Promise<IdeaComment[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return [];
  const { data, error } = await db
    .from("comments")
    .select("id, body, created_at, author:profiles!comments_author_id_fkey(username)")
    .eq("idea_id", ideaId)
    .order("created_at")
    .limit(200);
  if (error) throw new Error(`Could not load comments: ${error.message}`);
  return (data ?? []).map((c) => ({ id: c.id, body: c.body, date: day(c.created_at), author: c.author?.username ?? "" }));
}

export async function getIdeasByMaker(username: string) {
  const list = await allIdeas();
  return {
    posted: list.filter((i) => i.author === username),
    building: list.filter((i) => i.proposals.some((p) => p.selected && p.maker === username)),
  };
}

export async function getIdeaSlugs() {
  return (await allIdeas()).map((i) => i.slug);
}

/** Lightweight list for the sample-data duplicate check (the database uses similar_ideas). */
export async function getIdeaTitles() {
  return (await getIdeas()).map((i) => ({ slug: i.slug, title: i.title, votes: i.votes, status: i.status }));
}

/**
 * One public on/off setting. A failed read THROWS: errors are never cached, so a slow
 * database can't make the site believe for minutes that a switch is off.
 */
async function readSwitch(key: string): Promise<boolean | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const db = publicClient();
  if (!db) return null;
  const { data, error } = await db.from("platform_settings").select("value").eq("key", key).maybeSingle();
  if (error) throw new Error(`Could not read ${key}: ${error.message}`);
  return typeof data?.value === "boolean" ? data.value : null;
}

/** Tries twice, then uses the safe answer for this one visit only. */
async function switchOr(key: string, safe: boolean): Promise<boolean> {
  for (let i = 0; i < 2; i++) {
    try {
      return (await readSwitch(key)) ?? safe;
    } catch {
      /* slow database: try once more */
    }
  }
  return safe;
}

/** Admin switch: must a file be scanned before anyone can download it? (Safe default: yes.) */
export async function isScanRequired(): Promise<boolean> {
  return switchOr("files.scan_required", true);
}

/** Admin switch: may makers upload files right now? (Safe default: no.) */
export async function isFileHostingOn(): Promise<boolean> {
  return switchOr("files.hosting_enabled", false);
}

// ---------------------------------------------------------------------
// Search box index (header)
// ---------------------------------------------------------------------
export async function getSearchIndex() {
  const [products, makers] = await Promise.all([allPublished(), allMakers()]);
  return {
    products: products.slice(0, 200).map((p) => ({ slug: p.slug, title: p.title, tagline: p.tagline, hue: p.hue, glyph: p.glyph, platforms: p.platforms })),
    ideas: (await getIdeas()).slice(0, 200).map((i: Idea) => ({ slug: i.slug, title: i.title, status: i.status, votes: i.votes })),
    makers: makers.slice(0, 200).map((m) => ({ username: m.username, displayName: m.displayName, hue: m.hue, trustLevel: m.trustLevel })),
  };
}
export type SearchIndex = Awaited<ReturnType<typeof getSearchIndex>>;

// ---------------------------------------------------------------------
// Collections — rules over published software. Words: messages "collections.<key>".
// ---------------------------------------------------------------------
const collectionRules = {
  "from-ideas": { test: (p: Product) => Boolean(p.forIdea) },
  offline: { test: (p: Product) => p.tags.includes("offline") || p.permissions.every((x) => !/^Internet$/.test(x)) },
  "open-source": { test: (p: Product) => p.openSource },
  "ai-built": { test: (p: Product) => p.buildMethod !== "hand_coded" },
  urdu: { test: (p: Product) => p.tags.some((t) => t.includes("urdu")) || /Urdu/.test(p.tagline) },
} as const;
export type CollectionKey = keyof typeof collectionRules;

export async function getCollections() {
  const all = await allPublished();
  return (Object.keys(collectionRules) as CollectionKey[]).map((key) => {
    const items = all.filter(collectionRules[key].test).sort((a, b) => b.downloads - a.downloads);
    return { key, count: items.length, glyphs: items.slice(0, 4).map((p) => ({ glyph: p.glyph, hue: p.hue, slug: p.slug })) };
  });
}

export async function getCollectionProducts(key: string) {
  const r = collectionRules[key as CollectionKey];
  return r ? { items: (await allPublished()).filter(r.test) } : null;
}
