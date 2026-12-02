"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Mark all of the signed-in person's notifications read (RLS limits it to their own). */
export async function markAllReadAction(): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  if (!supabase) return { ok: false };
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return { ok: false };
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
  revalidatePath("/notifications");
  return { ok: !error };
}
