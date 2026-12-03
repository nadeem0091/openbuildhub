import "server-only";
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Cloudflare R2 (S3-compatible). SERVER ONLY — keys come from .env.local and
 * never reach the browser. Browsers only ever receive short-lived signed links.
 */
export const BUCKETS = { quarantine: "obh-quarantine", approved: "obh-approved", media: "obh-media" } as const;

const accountId = process.env.R2_ACCOUNT_ID ?? "";
export const isR2Configured = Boolean(accountId && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

let client: S3Client | null = null;
function s3() {
  if (!isR2Configured) throw new Error("R2 is not configured");
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  });
  return client;
}

/** 10-minute link that lets the browser PUT exactly this object (size and type are part of the signature). */
export function presignUpload(key: string, size: number, contentType: string) {
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: BUCKETS.quarantine, Key: key, ContentLength: size, ContentType: contentType }), {
    expiresIn: 600,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
}

/** 5-minute download link that always saves as a file (never opens in the browser). */
export function presignDownload(key: string, filename: string) {
  const safe = filename.replace(/[^\w.\- ()]+/g, "_").slice(0, 150) || "download";
  return getSignedUrl(
    s3(),
    new GetObjectCommand({
      Bucket: BUCKETS.approved,
      Key: key,
      ResponseContentDisposition: `attachment; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(safe)}`,
      ResponseContentType: "application/octet-stream",
    }),
    { expiresIn: 300 },
  );
}

/**
 * Moderator approval, step 1: copy quarantine → approved. The quarantine copy stays until the
 * database has said yes (then call deleteQuarantined), so a failed approval can be tried again.
 * If an earlier try already moved the file, finding it in the approved bucket is enough.
 */
export async function copyToApproved(key: string) {
  try {
    await s3().send(new CopyObjectCommand({ Bucket: BUCKETS.approved, Key: key, CopySource: `${BUCKETS.quarantine}/${encodeURIComponent(key)}` }));
  } catch (e) {
    const name = (e as { name?: string }).name;
    if (name !== "NoSuchKey" && name !== "NotFound") throw e;
    await s3().send(new HeadObjectCommand({ Bucket: BUCKETS.approved, Key: key }));
  }
}

export async function deleteQuarantined(key: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: BUCKETS.quarantine, Key: key }));
}
