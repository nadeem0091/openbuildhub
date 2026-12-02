import "server-only";
import { createClient } from "@/lib/supabase/server";

export type OpenReport = {
  targetType: string;
  targetId: string;
  firstId: string;
  reasons: string[];
  count: number;
  details: { reporter: string; reason: string; text: string; date: string }[];
  label: string;
  link: string | null;
  hidden: boolean;
};

/** Open reports grouped by the thing reported (moderators only; RLS shows them every report). */
export async function getOpenReports(): Promise<OpenReport[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("reports")
    .select("id, target_type, target_id, reason, details, created_at, reporter:profiles!reports_reporter_id_fkey(username)")
    .eq("status", "open")
    .order("created_at")
    .limit(300);
  const groups = new Map<string, OpenReport>();
  for (const r of data ?? []) {
    const key = `${r.target_type}:${r.target_id}`;
    const g = groups.get(key) ?? { targetType: r.target_type, targetId: r.target_id, firstId: r.id, reasons: [], count: 0, details: [], label: r.target_id, link: null, hidden: false };
    g.count += 1;
    if (!g.reasons.includes(r.reason)) g.reasons.push(r.reason);
    g.details.push({ reporter: r.reporter?.username ?? "", reason: r.reason, text: r.details, date: r.created_at.slice(0, 10) });
    groups.set(key, g);
  }
  // readable names + links for what was reported
  await Promise.all(
    [...groups.values()].map(async (g) => {
      if (g.targetType === "product") {
        const { data: p } = await supabase.from("products").select("title, slug, quarantined_at").eq("id", g.targetId).maybeSingle();
        if (p) Object.assign(g, { label: p.title, link: `/products/${p.slug}`, hidden: Boolean(p.quarantined_at) });
      } else if (g.targetType === "file") {
        const { data: f } = await supabase.from("product_files").select("original_filename, quarantined_at, product:products(slug)").eq("id", g.targetId).maybeSingle();
        if (f) Object.assign(g, { label: f.original_filename, link: f.product ? `/products/${f.product.slug}` : null, hidden: Boolean(f.quarantined_at) });
      } else if (g.targetType === "idea") {
        const { data: i } = await supabase.from("ideas").select("title, slug").eq("id", g.targetId).maybeSingle();
        if (i) Object.assign(g, { label: i.title, link: `/ideas/${i.slug}` });
      } else if (g.targetType === "comment") {
        const { data: c } = await supabase.from("comments").select("body, idea:ideas(slug)").eq("id", g.targetId).maybeSingle();
        if (c) Object.assign(g, { label: c.body.slice(0, 140), link: c.idea ? `/ideas/${c.idea.slug}` : null });
      } else if (g.targetType === "review") {
        const { data: v } = await supabase.from("reviews").select("body, product:products(slug)").eq("id", g.targetId).maybeSingle();
        if (v) Object.assign(g, { label: v.body.slice(0, 140), link: v.product ? `/products/${v.product.slug}` : null });
      } else if (g.targetType === "user") {
        const { data: u } = await supabase.from("profiles").select("display_name, username").eq("id", g.targetId).maybeSingle();
        if (u) Object.assign(g, { label: u.display_name, link: `/makers/${u.username}` });
      }
    }),
  );
  return [...groups.values()].sort((a, b) => Number(b.reasons.includes("malware")) - Number(a.reasons.includes("malware")) || b.count - a.count);
}
