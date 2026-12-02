"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

/** A moderator records the answer to a legal request (the database checks the role). */
export async function resolveLegalRequestAction(id: string, decision: "removed" | "rejected", note: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = await getTranslations("admin");
  const supabase = await createClient();
  if (!supabase || !z.uuid().safeParse(id).success || !["removed", "rejected"].includes(decision)) return { ok: false, error: t("failed") };
  const { error } = await supabase.rpc("resolve_takedown", { tid: id, decision, note: note.trim().slice(0, 500) || undefined });
  if (error) return { ok: false, error: /moderators only/.test(error.message) ? t("notAllowed") : t("failed") };
  revalidatePath("/admin/legal");
  return { ok: true };
}
