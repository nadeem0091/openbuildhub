"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { CATALOG_TAG } from "@/lib/data";

type Result<T = null> = { ok: true; data: T } | { ok: false; error: string };

const reportSchema = z.object({
  targetType: z.enum(["product", "file", "review", "comment", "idea", "user"]),
  targetId: z.uuid(),
  reason: z.enum(["malware", "copyright", "cracked", "scam", "spam", "harassment", "other"]),
  details: z.string().trim().max(1000),
});

export async function fileReportAction(input: z.input<typeof reportSchema>): Promise<Result<{ quarantined: boolean }>> {
  const t = await getTranslations("reports");
  const supabase = await createClient();
  const { data: claims } = (await supabase?.auth.getClaims()) ?? { data: null };
  if (!supabase || !claims?.claims?.sub) return { ok: false, error: t("signIn") };
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("failed") };
  const d = parsed.data;
  const { data, error } = await supabase.rpc("file_report", { target_type: d.targetType, target_id: d.targetId, reason: d.reason, details: d.details });
  if (error) {
    const m = error.message;
    return { ok: false, error: t(/own content/.test(m) ? "own" : /too many/.test(m) ? "tooMany" : /suspended/.test(m) ? "suspended" : "failed") };
  }
  if (data === "quarantined") updateTag(CATALOG_TAG);
  return { ok: true, data: { quarantined: data === "quarantined" } };
}

const resolveSchema = z.object({ reportId: z.uuid(), decision: z.enum(["confirm", "dismiss"]), action: z.enum(["none", "hide"]), note: z.string().trim().max(500) });

export async function resolveReportAction(input: z.input<typeof resolveSchema>): Promise<Result> {
  const t = await getTranslations("reports");
  const supabase = await createClient();
  const parsed = resolveSchema.safeParse(input);
  if (!supabase || !parsed.success) return { ok: false, error: t("failed") };
  const d = parsed.data;
  const { error } = await supabase.rpc("resolve_report", { rid: d.reportId, decision: d.decision, action: d.action, note: d.note || undefined });
  if (error) return { ok: false, error: t(/moderators only/.test(error.message) ? "onlyMods" : "failed") };
  updateTag(CATALOG_TAG);
  revalidatePath("/admin/reports");
  return { ok: true, data: null };
}
