"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { copyToApproved, deleteQuarantined } from "@/lib/r2";
import { CATALOG_TAG } from "@/lib/data";

type Result = { ok: true } | { ok: false; error: string };

const fileSchema = z.object({ fileId: z.uuid(), decision: z.enum(["approve", "reject", "block"]), note: z.string().trim().max(500).optional() });
const productSchema = z.object({ productId: z.uuid(), decision: z.enum(["approve", "needs_changes", "reject"]), note: z.string().trim().max(1000).optional() });

/** Approve copies the file out of quarantine first, then marks it approved (the database re-checks the role). */
export async function decideFileAction(input: z.input<typeof fileSchema>): Promise<Result> {
  const t = await getTranslations("moderation");
  const parsed = fileSchema.safeParse(input);
  const supabase = await createClient();
  if (!parsed.success || !supabase) return { ok: false, error: t("failed") };
  const { fileId, decision, note } = parsed.data;
  if (decision === "approve") {
    // never move a file the scanner hasn't finished with
    const { data: f } = await supabase.from("product_files").select("scan_status, approval_status").eq("id", fileId).maybeSingle();
    const { data: rule } = await supabase.from("platform_settings").select("value").eq("key", "files.scan_required").maybeSingle();
    const ok = rule?.value === false ? ["clean", "suspicious", "error", "queued", "scanning"] : ["clean", "suspicious", "error"];
    if (!f || !ok.includes(f.scan_status) || f.approval_status !== "pending") return { ok: false, error: t("notScanned") };
  }
  const { data: key, error } = await supabase.rpc("moderate_file", { fid: fileId, decision, note: note || undefined });
  if (error || !key) return { ok: false, error: /moderators only/.test(error?.message ?? "") ? t("onlyMods") : /malicious/.test(error?.message ?? "") ? t("noMalware") : t("failed") };
  if (decision === "approve") {
    try {
      await copyToApproved(key);
    } catch {
      return { ok: false, error: t("copyFailed") };
    }
    const { error: e2 } = await supabase.rpc("moderator_promote_file", { fid: fileId });
    if (e2) return { ok: false, error: t("failed") }; // the quarantine copy is still there: trying again works
    await deleteQuarantined(key).catch(() => {}); // only a leftover copy; the approval already counts
  }
  revalidatePath("/admin/moderation");
  return { ok: true };
}

export async function decideProductAction(input: z.input<typeof productSchema>): Promise<Result> {
  const t = await getTranslations("moderation");
  const parsed = productSchema.safeParse(input);
  const supabase = await createClient();
  if (!parsed.success || !supabase) return { ok: false, error: t("failed") };
  const { productId, decision, note } = parsed.data;
  if (decision !== "approve" && !note) return { ok: false, error: t("noteRequired") };
  const { error } = await supabase.rpc("moderate_product", { pid: productId, decision, note: note || undefined });
  if (error) return { ok: false, error: /each file/.test(error.message) ? t("filesFirst") : /moderators only/.test(error.message) ? t("onlyMods") : t("failed") };
  updateTag(CATALOG_TAG);
  revalidatePath("/admin/moderation");
  return { ok: true };
}
