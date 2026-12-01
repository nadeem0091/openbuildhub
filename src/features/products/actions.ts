"use server";

import { updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { CATALOG_TAG } from "@/lib/data";
import { detectLinkKind, draftSchema, type DraftInput } from "./schema";

type Result<T> = { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string> };

async function me() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub as string | undefined;
  return id ? { supabase, id } : null;
}

/**
 * Create or update the signed-in maker's draft (product, tags, latest draft
 * version and its download link). RLS + column grants make sure only the
 * owner's own content fields can change; status never changes here.
 */
export async function saveDraftAction(input: DraftInput): Promise<Result<{ productId: string; slug: string; status: string }>> {
  const t = await getTranslations("publish");
  const user = await me();
  if (!user) return { ok: false, error: t("signInFirst") };
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors = Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]));
    return { ok: false, error: t("checkFields"), fieldErrors };
  }
  const d = parsed.data;
  const db = user.supabase;

  let categoryId: string | null = null;
  if (d.category) {
    const { data: c } = await db.from("categories").select("id").eq("slug", d.category).maybeSingle();
    categoryId = c?.id ?? null;
  }
  const content = {
    title: d.title,
    tagline: d.tagline,
    description: d.description,
    category_id: categoryId,
    kinds: d.kinds,
    platforms: d.platforms,
    license_type: d.license ?? null,
    build_method: d.build ?? null,
    is_open_source: d.openSource,
    repo_url: d.repoUrl || null,
  };

  let productId = d.productId;
  if (productId) {
    const { error } = await db.from("products").update(content).eq("id", productId);
    if (error) return { ok: false, error: t("saveFailed") };
  } else {
    const { data: created, error } = await db.from("products").insert({ ...content, owner_id: user.id }).select("id").single();
    if (error || !created) return { ok: false, error: t("saveFailed") };
    productId = created.id;
  }

  const { data: product } = await db.from("products").select("slug, status").eq("id", productId).single();
  const editable = product?.status === "draft" || product?.status === "needs_changes";

  // tags (database function checks ownership and cleans the words)
  await db.rpc("set_product_tags", { pid: productId, tag_names: d.tags });

  // latest draft version + its single download link
  if (editable) {
    const { data: existing } = await db.from("product_versions").select("id").eq("product_id", productId).eq("status", "draft").order("created_at", { ascending: false }).limit(1).maybeSingle();
    let versionId = existing?.id;
    if (versionId) {
      await db.from("product_versions").update({ version: d.version, release_notes: d.notes }).eq("id", versionId);
    } else {
      const { data: v } = await db.from("product_versions").insert({ product_id: productId, version: d.version, release_notes: d.notes }).select("id").single();
      versionId = v?.id;
    }
    if (versionId) {
      await db.from("external_links").delete().eq("version_id", versionId);
      if (d.linkUrl) await db.from("external_links").insert({ version_id: versionId, kind: detectLinkKind(d.linkUrl), url: d.linkUrl });
    }
  }
  return { ok: true, data: { productId: productId!, slug: String(product?.slug ?? ""), status: String(product?.status ?? "draft") } };
}

/** Submit for publishing. The database decides: publish now (trusted/moderator) or review queue. */
export async function submitProductAction(productId: string, confirmRights: boolean): Promise<Result<{ status: string; slug: string }>> {
  const t = await getTranslations("publish");
  const user = await me();
  if (!user) return { ok: false, error: t("signInFirst") };
  const { data, error } = await user.supabase.rpc("submit_product", { pid: productId, confirm_rights: confirmRights });
  if (error) {
    const msg = /incomplete/.test(error.message) ? t("incomplete") : /download link/.test(error.message) ? t("needsLink") : /rights/.test(error.message) ? t("needsRights") : t("submitFailed");
    return { ok: false, error: msg };
  }
  const { data: p } = await user.supabase.from("products").select("slug").eq("id", productId).single();
  updateTag(CATALOG_TAG);
  return { ok: true, data: { status: String(data), slug: String(p?.slug ?? "") } };
}
