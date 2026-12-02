"use server";

import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { deleteQuarantined, isR2Configured, presignUpload } from "@/lib/r2";

type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type MyFile = {
  id: string;
  name: string;
  size: number;
  scanStatus: string;
  approval: string;
  reason: string | null;
};

async function me() {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub as string | undefined;
  return id ? { supabase, id } : null;
}

const startSchema = z.object({
  productId: z.uuid(),
  name: z.string().trim().min(1).max(200),
  size: z.number().int().positive(),
  type: z.string().max(120).optional(),
});

/** Checks limits in the database, then returns a 10-minute upload link into quarantine. */
export async function startUploadAction(input: z.input<typeof startSchema>): Promise<Result<{ fileId: string; url: string; contentType: string }>> {
  const t = await getTranslations("files");
  if (!isR2Configured) return { ok: false, error: t("notConfigured") };
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: t("failed") };
  const { productId, name, size } = parsed.data;
  const { data, error } = await user.supabase.rpc("begin_file_upload", { pid: productId, file_name: name, file_size: size });
  if (error || !data?.[0]) {
    const m = error?.message ?? "";
    const key = /file hosting is off/.test(m) ? "hostingOff" : /type not allowed/.test(m) ? "badType" : /too large/.test(m) ? "tooLarge" : /daily upload/.test(m) ? "dailyLimit" : /quota/.test(m) ? "quota" : /storage full/.test(m) ? "platformFull" : /too many files/.test(m) ? "tooMany" : /bad file name/.test(m) ? "badName" : /save the draft/.test(m) ? "saveFirst" : /drafts/.test(m) ? "onlyDrafts" : "failed";
    return { ok: false, error: t(key) };
  }
  // The signed link fixes the type, so the browser must send exactly this one.
  const contentType = "application/octet-stream";
  const url = await presignUpload(data[0].storage_key, size, contentType);
  return { ok: true, data: { fileId: data[0].file_id, url, contentType } };
}

/** The browser finished the upload: queue the scan. (The scanner re-measures the real size.) */
export async function finishUploadAction(fileId: string): Promise<Result<null>> {
  const t = await getTranslations("files");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const { error } = await user.supabase.rpc("finish_file_upload", { fid: fileId });
  return error ? { ok: false, error: t("failed") } : { ok: true, data: null };
}

export async function removeFileAction(fileId: string): Promise<Result<null>> {
  const t = await getTranslations("files");
  const user = await me();
  if (!user) return { ok: false, error: t("signIn") };
  const { data: key, error } = await user.supabase.rpc("remove_my_file", { fid: fileId });
  if (error || !key) return { ok: false, error: t("cannotRemove") };
  try {
    await deleteQuarantined(key);
  } catch {
    /* already gone — the database row is removed either way */
  }
  return { ok: true, data: null };
}

/** The maker's files for one software item (for the upload list and its live scan status). */
export async function listMyFilesAction(productId: string): Promise<MyFile[]> {
  const user = await me();
  if (!user) return [];
  const { data } = await user.supabase
    .from("product_files")
    .select("id, original_filename, declared_size, size_bytes, scan_status, approval_status, rejected_reason, created_at")
    .eq("product_id", productId)
    .eq("uploader_id", user.id)
    .order("created_at");
  return (data ?? []).map((f) => ({ id: f.id, name: f.original_filename, size: f.size_bytes ?? f.declared_size, scanStatus: f.scan_status, approval: f.approval_status, reason: f.rejected_reason }));
}
