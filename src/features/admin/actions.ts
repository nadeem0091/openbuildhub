"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CATALOG_TAG } from "@/lib/data";

type Result = { ok: true } | { ok: false; error: string };

async function client() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? supabase : null;
}

function explain(message: string, t: (k: string) => string) {
  if (/only admins|moderators only/.test(message)) return t("notAllowed");
  if (/wrong shape/.test(message)) return t("wrongShape");
  if (/out of range/.test(message)) return t("outOfRange");
  if (/not on yourself|cannot remove their own/.test(message)) return t("notYourself");
  return t("failed");
}

/** Save one setting. The database checks the role and that the value keeps its shape. */
export async function updateSettingAction(key: string, value: unknown): Promise<Result> {
  const t = await getTranslations("admin");
  const supabase = await client();
  if (!supabase || !/^[a-z0-9_.]+$/.test(key)) return { ok: false, error: t("failed") };
  const { error } = await supabase.rpc("admin_update_setting", { setting_key: key, new_value: value as never });
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG); // public pages read some settings (e.g. file hosting on/off)
  revalidatePath("/admin/settings");
  return { ok: true };
}

const userSchema = z.object({ id: z.uuid(), suspend: z.boolean().optional(), verify: z.boolean().optional(), note: z.string().trim().max(300).optional() });
export async function setUserAction(input: z.input<typeof userSchema>): Promise<Result> {
  const t = await getTranslations("admin");
  const supabase = await client();
  const parsed = userSchema.safeParse(input);
  if (!supabase || !parsed.success) return { ok: false, error: t("failed") };
  const d = parsed.data;
  const { error } = await supabase.rpc("admin_set_user", { target: d.id, suspend: d.suspend, verify: d.verify, note: d.note || undefined });
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG); // trust badges are shown on public pages
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function setRoleAction(id: string, role: "moderator" | "admin", grant: boolean): Promise<Result> {
  const t = await getTranslations("admin");
  const supabase = await client();
  if (!supabase || !z.uuid().safeParse(id).success) return { ok: false, error: t("failed") };
  const { error } = await supabase.rpc("admin_set_role", { target: id, target_role: role, grant_role: grant });
  if (error) return { ok: false, error: explain(error.message, t) };
  revalidatePath("/admin/users");
  return { ok: true };
}

const ideaSchema = z.object({ id: z.uuid(), decision: z.enum(["close", "merge", "reopen"]), reason: z.string().trim().max(300).optional(), into: z.string().trim().max(120).optional() });
export async function moderateIdeaAction(input: z.input<typeof ideaSchema>): Promise<Result> {
  const t = await getTranslations("admin");
  const supabase = await client();
  const parsed = ideaSchema.safeParse(input);
  if (!supabase || !parsed.success) return { ok: false, error: t("failed") };
  const d = parsed.data;
  let intoId: string | undefined;
  if (d.decision === "merge") {
    // the moderator types the address (slug) of the idea that stays
    const slug = (d.into ?? "").replace(/^.*\/ideas\//, "").replace(/\/$/, "");
    const { data: target } = await supabase.from("ideas").select("id").eq("slug", slug).maybeSingle();
    if (!target) return { ok: false, error: t("mergeUnknown") };
    intoId = target.id;
  }
  const { error } = await supabase.rpc("moderate_idea", { iid: d.id, decision: d.decision, reason: d.reason || undefined, into_id: intoId });
  if (error) return { ok: false, error: explain(error.message, t) };
  updateTag(CATALOG_TAG);
  revalidatePath("/admin/ideas");
  return { ok: true };
}
