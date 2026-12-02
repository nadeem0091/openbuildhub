import { createHash, createHmac } from "node:crypto";
import type { NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { isR2Configured, presignDownload } from "@/lib/r2";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" };

function plain(status: number, text: string) {
  return new Response(text, { status, headers: { ...SAFE_HEADERS, "Content-Type": "text/plain; charset=utf-8" } });
}

/**
 * Download one approved file:
 * 1. the database checks the file is approved and public, rate-limits, and counts
 *    one download per visitor per day (the visitor is a salted daily hash, never a raw IP);
 * 2. we answer with a redirect to a 5-minute private storage link that always saves as a file.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/download/[fileId]">) {
  const { fileId } = await ctx.params;
  const t = await getTranslations("download");
  const secret = process.env.DOWNLOAD_SECRET ?? "";
  if (!UUID.test(fileId)) return plain(404, t("missing"));
  if (!isR2Configured || secret.length < 32) return plain(503, t("notConnected"));
  const supabase = await createClient();
  if (!supabase) return plain(503, t("notConnected"));

  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const visitor = createHash("sha256").update(`${secret}|${ip}|${day}`).digest("hex");
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", secret).update(`${fileId}:${visitor}:${ts}`).digest("hex");

  const { data, error } = await supabase.rpc("record_download", { fid: fileId, visitor_hash: visitor, ts, sig });
  if (error) {
    if (error.code === "54000") return plain(429, t("tooMany"));
    if (error.code === "P0002") return plain(404, t("missing"));
    return plain(500, t("failed"));
  }
  const row = data?.[0];
  if (!row) return plain(404, t("missing"));
  const url = await presignDownload(row.storage_key, row.original_filename);
  return new Response(null, { status: 302, headers: { ...SAFE_HEADERS, Location: url } });
}
