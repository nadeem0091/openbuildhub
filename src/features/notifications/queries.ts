import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Note = { id: string; type: string; data: Record<string, string | number | null>; url: string | null; read: boolean; date: string };

async function session() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ? supabase : null;
}

/** Unread count for the header bell (RLS: only your own). */
export const getUnreadCount = cache(async () => {
  const supabase = await session();
  if (!supabase) return 0;
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null);
  return count ?? 0;
});

export async function getMyNotifications(limit = 50): Promise<Note[] | null> {
  const supabase = await session();
  if (!supabase) return null;
  const { data } = await supabase.from("notifications").select("id, type, data, url, read_at, created_at").order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map((n) => ({ id: n.id, type: n.type, data: (n.data ?? {}) as Note["data"], url: n.url, read: Boolean(n.read_at), date: n.created_at }));
}

export type KarmaRow = { reason: string; amount: number; date: string };
export async function getMyKarma(limit = 20): Promise<KarmaRow[]> {
  const supabase = await session();
  if (!supabase) return [];
  const { data: claims } = await supabase.auth.getClaims();
  const { data } = await supabase
    .from("karma_transactions")
    .select("reason, amount, created_at")
    .eq("user_id", claims!.claims!.sub as string)
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []).map((k) => ({ reason: k.reason, amount: k.amount, date: k.created_at.slice(0, 10) }));
}
