import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { DraftInput } from "./schema";

export type MyProduct = { id: string; slug: string; title: string; status: string; glyph: string; hue: number; version: string; updatedAt: string; note: string | null };

/** The signed-in maker's own software, every status (RLS shows only their rows + public ones; we filter by owner). */
export async function getMyProducts(): Promise<MyProduct[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub as string | undefined;
  if (!uid) return [];
  const { data } = await supabase
    .from("products")
    .select("id, slug, title, status, glyph, hue, updated_at, moderation_note, product_versions(version, created_at)")
    .eq("owner_id", uid)
    .order("updated_at", { ascending: false });
  return (data ?? []).map((p) => {
    const versions = [...(p.product_versions ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { id: p.id, slug: p.slug, title: p.title, status: p.status, glyph: p.glyph, hue: p.hue, version: versions[0]?.version ?? "", updatedAt: p.updated_at.slice(0, 10), note: p.moderation_note };
  });
}

/** Load one of the maker's own drafts into the wizard's shape. */
export async function getMyDraft(productId: string): Promise<(DraftInput & { status: string; slug: string }) | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data: p } = await supabase
    .from("products")
    .select("id, slug, status, title, tagline, description, kinds, platforms, tag_list, license_type, build_method, is_open_source, repo_url, category:categories(slug), product_versions(version, release_notes, status, created_at, external_links(url))")
    .eq("id", productId)
    .maybeSingle();
  if (!p) return null;
  const v = [...(p.product_versions ?? [])].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  return {
    productId: p.id,
    slug: p.slug,
    status: p.status,
    title: p.title,
    tagline: p.tagline,
    description: p.description,
    category: p.category?.slug ?? "",
    kinds: p.kinds as DraftInput["kinds"],
    platforms: p.platforms as DraftInput["platforms"],
    tags: p.tag_list,
    license: p.license_type ?? undefined,
    build: p.build_method ?? undefined,
    openSource: p.is_open_source,
    repoUrl: p.repo_url ?? "",
    version: v?.version ?? "1.0.0",
    notes: v?.release_notes ?? "",
    linkUrl: v?.external_links?.[0]?.url ?? "",
  };
}
