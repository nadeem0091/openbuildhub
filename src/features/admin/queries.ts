import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Role = "none" | "moderator" | "admin";

/** The signed-in person's highest role (checked again by the database on every action). */
export const getMyRole = cache(async (): Promise<{ signedIn: boolean; role: Role }> => {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, role: "none" };
  const { data } = await supabase.auth.getClaims();
  const uid = data?.claims?.sub as string | undefined;
  if (!uid) return { signedIn: false, role: "none" };
  const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", uid);
  const list = (roles ?? []).map((r) => r.role);
  return { signedIn: true, role: list.includes("admin") ? "admin" : list.includes("moderator") ? "moderator" : "none" };
});

export type Overview = {
  users: number;
  users_7d: number;
  suspended: number;
  products: Record<string, number> | null;
  ideas: Record<string, number> | null;
  trust: Record<string, number> | null;
  review_queue: number;
  files_pending: number;
  open_reports: number;
  downloads_7d: number;
  storage: { budget_bytes: number; approved_bytes: number; quarantine_bytes: number; rejected_bytes: number; files: number; top: { username: string; bytes: number; files: number }[] };
};

export async function getOverview(): Promise<Overview | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("admin_overview");
  return error ? null : (data as unknown as Overview);
}

export type Setting = { key: string; value: unknown; isPublic: boolean; description: string; updatedAt: string };
export async function getSettings(): Promise<Setting[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.from("platform_settings").select("key, value, is_public, description, updated_at").order("key");
  return (data ?? []).map((s) => ({ key: s.key, value: s.value, isPublic: s.is_public, description: s.description, updatedAt: s.updated_at.slice(0, 10) }));
}

export type AdminUser = {
  id: string;
  username: string;
  name: string;
  trust: string;
  karma: number;
  suspended: boolean;
  verified: boolean;
  roles: string[];
  products: number;
  storageBytes: number;
  joined: string;
};
export async function findUsers(q: string): Promise<AdminUser[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("admin_find_users", { q, lim: 100 });
  // never show "nobody found" when the search itself failed
  if (error) throw new Error(`admin_find_users: ${error.message}`);
  return (data ?? []).map((u) => ({
    id: u.id,
    username: u.username,
    name: u.display_name,
    trust: u.trust_level,
    karma: u.karma,
    suspended: u.is_suspended,
    verified: u.is_verified_maker,
    roles: u.roles,
    products: u.products,
    storageBytes: Number(u.storage_bytes),
    joined: u.created_at.slice(0, 10),
  }));
}

export type AuditRow = { id: number; actor: string | null; action: string; targetType: string; targetId: string | null; details: Record<string, unknown>; date: string };
export async function getAuditLog(action?: string): Promise<AuditRow[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  let query = supabase
    .from("audit_logs")
    .select("id, action, target_type, target_id, details, created_at, actor:profiles!audit_logs_actor_id_fkey(username)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (action) query = query.like("action", `${action}%`);
  const { data } = await query;
  return (data ?? []).map((a) => ({
    id: a.id,
    actor: a.actor?.username ?? null,
    action: a.action,
    targetType: a.target_type,
    targetId: a.target_id,
    details: (a.details ?? {}) as Record<string, unknown>,
    date: a.created_at,
  }));
}

export type AdminIdea = { id: string; slug: string; title: string; status: string; votes: number; proposals: number; created: string; closedReason: string | null };
export async function getAdminIdeas(q: string): Promise<AdminIdea[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  let query = supabase.from("ideas").select("id, slug, title, status, upvote_count, proposal_count, created_at, closed_reason").order("created_at", { ascending: false }).limit(100);
  if (q) query = query.ilike("title", `%${q}%`);
  const { data } = await query;
  return (data ?? []).map((i) => ({ id: i.id, slug: i.slug, title: i.title, status: i.status, votes: i.upvote_count, proposals: i.proposal_count, created: i.created_at.slice(0, 10), closedReason: i.closed_reason }));
}
