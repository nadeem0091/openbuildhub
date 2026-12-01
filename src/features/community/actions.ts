"use server";

import { updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CATALOG_TAG } from "@/lib/data";
import type { FormState } from "@/features/form-state";

async function me() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub as string | undefined;
  return id ? { supabase, id } : null;
}

type Toggle = { ok: true; on: boolean } | { ok: false; error: string };

export async function toggleBookmarkAction(productId: string): Promise<Toggle> {
  const t = await getTranslations("community");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const { data: existing } = await user.supabase.from("bookmarks").select("product_id").eq("user_id", user.id).eq("product_id", productId).maybeSingle();
  const { error } = existing
    ? await user.supabase.from("bookmarks").delete().eq("user_id", user.id).eq("product_id", productId)
    : await user.supabase.from("bookmarks").insert({ user_id: user.id, product_id: productId });
  if (error) return { ok: false, error: t("failed") };
  return { ok: true, on: !existing };
}

export async function toggleFollowAction(username: string): Promise<Toggle> {
  const t = await getTranslations("community");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const { data: target } = await user.supabase.from("profiles").select("id").eq("username", username).maybeSingle();
  if (!target || target.id === user.id) return { ok: false, error: t("failed") };
  const { data: existing } = await user.supabase.from("follows").select("following_id").eq("follower_id", user.id).eq("following_id", target.id).maybeSingle();
  const { error } = existing
    ? await user.supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", target.id)
    : await user.supabase.from("follows").insert({ follower_id: user.id, following_id: target.id });
  if (error) return { ok: false, error: t("failed") };
  updateTag(CATALOG_TAG); // follower counts on profiles
  return { ok: true, on: !existing };
}

export async function toggleHelpfulAction(reviewId: string): Promise<Toggle> {
  const t = await getTranslations("community");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const { data: existing } = await user.supabase.from("review_helpful_votes").select("review_id").eq("user_id", user.id).eq("review_id", reviewId).maybeSingle();
  const { error } = existing
    ? await user.supabase.from("review_helpful_votes").delete().eq("user_id", user.id).eq("review_id", reviewId)
    : await user.supabase.from("review_helpful_votes").insert({ user_id: user.id, review_id: reviewId });
  if (error) return { ok: false, error: error.code === "42501" ? t("ownReview") : t("failed") };
  updateTag(CATALOG_TAG);
  return { ok: true, on: !existing };
}

const reviewSchema = z.object({
  productId: z.uuid(),
  rating: z.coerce.number().int().min(1, { error: "pick" }).max(5),
  body: z.string().trim().max(2000),
});

/** Write or update your one review. The database decides who may review (RLS). */
export async function saveReviewAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const t = await getTranslations("community");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const parsed = reviewSchema.safeParse({ productId: formData.get("productId"), rating: formData.get("rating"), body: formData.get("body") ?? "" });
  if (!parsed.success) return { ok: false, fieldErrors: { rating: t("pickStars") } };
  const { productId, rating, body } = parsed.data;
  const { data: mine } = await user.supabase.from("reviews").select("id").eq("product_id", productId).eq("author_id", user.id).maybeSingle();
  const { error } = mine
    ? await user.supabase.from("reviews").update({ rating, body }).eq("id", mine.id)
    : await user.supabase.from("reviews").insert({ product_id: productId, author_id: user.id, rating, body });
  if (error) return { ok: false, error: error.code === "42501" ? t("cannotReview") : t("failed") };
  updateTag(CATALOG_TAG);
  return { ok: true, message: mine ? t("reviewUpdated") : t("reviewSaved") };
}

export async function deleteReviewAction(productId: string): Promise<Toggle> {
  const t = await getTranslations("community");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const { error } = await user.supabase.from("reviews").delete().eq("product_id", productId).eq("author_id", user.id);
  if (error) return { ok: false, error: t("failed") };
  updateTag(CATALOG_TAG);
  return { ok: true, on: false };
}
