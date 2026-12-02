import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ScanResult = { scanner: string; verdict: string; details: Record<string, unknown> };
export type QueueFile = {
  id: string;
  name: string;
  size: number;
  type: string | null;
  sha256: string | null;
  scanStatus: string;
  approval: string;
  signer: string | null;
  apkCert: string | null;
  reason: string | null;
  results: ScanResult[];
};
export type QueueItem = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  kinds: string[];
  status: string;
  updatedAt: string;
  owner: { username: string; name: string; trust: string } | null;
  version: string;
  links: { kind: string; url: string }[];
  files: QueueFile[];
};

export async function amIModerator() {
  const supabase = await createClient();
  if (!supabase) return false;
  const { data } = await supabase.rpc("am_i_moderator");
  return data === true;
}

/** Software waiting for a moderator (RLS lets moderators read every product and file). */
export async function getModerationQueue(): Promise<QueueItem[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("products")
    .select(
      "id, slug, title, tagline, kinds, status, updated_at, owner:profiles!products_owner_id_fkey(username, display_name, trust_level), product_versions(id, version, status, created_at, external_links(kind, url)), product_files(id, version_id, original_filename, declared_size, size_bytes, detected_type, sha256, scan_status, approval_status, signer_name, apk_cert_sha256, rejected_reason, created_at, file_scan_results(scanner, verdict, details, created_at))",
    )
    .in("status", ["in_review", "scanning"])
    .order("updated_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => {
    const version = [...(p.product_versions ?? [])].filter((v) => v.status !== "published" && v.status !== "rejected").sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    const files = (p.product_files ?? []).filter((f) => !version || f.version_id === version.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      tagline: p.tagline,
      kinds: p.kinds,
      status: p.status,
      updatedAt: p.updated_at.slice(0, 10),
      owner: p.owner ? { username: p.owner.username, name: p.owner.display_name, trust: p.owner.trust_level } : null,
      version: version?.version ?? "",
      links: version?.external_links ?? [],
      files: files.map((f) => ({
        id: f.id,
        name: f.original_filename,
        size: f.size_bytes ?? f.declared_size,
        type: f.detected_type,
        sha256: f.sha256,
        scanStatus: f.scan_status,
        approval: f.approval_status,
        signer: f.signer_name,
        apkCert: f.apk_cert_sha256,
        reason: f.rejected_reason,
        results: (f.file_scan_results ?? []).map((r) => ({ scanner: r.scanner, verdict: r.verdict, details: (r.details ?? {}) as Record<string, unknown> })),
      })),
    };
  });
}
