"use server";

import { createHash, createHmac } from "node:crypto";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const schema = z
  .object({
    kind: z.enum(["copyright", "privacy", "other"]),
    name: z.string().trim().min(2).max(120),
    email: z.email().max(200),
    organisation: z.string().trim().max(200),
    work: z.string().trim().min(5).max(2000),
    url: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]),
    statement: z.literal(true),
  })
  .refine((d) => d.kind !== "copyright" || d.url !== "", { path: ["url"] });

/**
 * Copyright takedowns and other legal requests, also from people without an account.
 * The sender is a salted daily hash (no raw IP), and the call is signed so it can't be sent
 * to the database directly (same secret as downloads).
 */
export async function sendLegalRequestAction(input: z.input<typeof schema>): Promise<{ ok: true } | { ok: false; error: string }> {
  const t = await getTranslations("legal.copyright");
  const secret = process.env.DOWNLOAD_SECRET ?? "";
  const supabase = await createClient();
  if (!supabase || secret.length < 32) return { ok: false, error: t("notConnected") };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("fieldsHint") };
  const d = parsed.data;
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const sender = createHash("sha256").update(`${secret}|legal|${ip}|${new Date().toISOString().slice(0, 10)}`).digest("hex");
  const ts = Math.floor(Date.now() / 1000);
  const sig = createHmac("sha256", secret).update(`takedown:${sender}:${ts}`).digest("hex");
  const { error } = await supabase.rpc("submit_takedown", {
    sender, ts, sig, kind: d.kind, name: d.name, email: d.email, organisation: d.organisation, work: d.work, infringing_url: d.url, statement: true, // empty for non-copyright requests (the database stores null)
  });
  if (error) return { ok: false, error: error.code === "54000" ? t("tooMany") : t("failed") };
  return { ok: true };
}
