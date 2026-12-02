// Checks the R2 buckets and sets the browser upload rules (CORS).
// Reads keys from .env.local; never prints them.
// Usage: node scripts/r2-setup.mjs [extraOrigin]   e.g. node scripts/r2-setup.mjs https://openbuildhub.com
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { S3Client, HeadBucketCommand, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, PutBucketCorsCommand, GetBucketCorsCommand } from "@aws-sdk/client-s3";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const account = env.R2_ACCOUNT_ID;
const endpoint = `https://${account}.r2.cloudflarestorage.com`;
const s3 = new S3Client({ region: "auto", endpoint, credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY } });

const buckets = ["obh-quarantine", "obh-approved", "obh-media"];
const browserUpload = ["obh-quarantine", "obh-media"]; // browsers PUT here with short-lived signed links
const origins = ["http://localhost:3000", ...process.argv.slice(2)];
let ok = true;

for (const b of buckets) {
  const key = `healthcheck/${randomUUID()}.txt`;
  try {
    await s3.send(new HeadBucketCommand({ Bucket: b }));
    await s3.send(new PutObjectCommand({ Bucket: b, Key: key, Body: "ok", ContentType: "text/plain" }));
    const got = await s3.send(new GetObjectCommand({ Bucket: b, Key: key }));
    const body = await got.Body.transformToString();
    // a stranger (no signature) must not be able to read the file
    const anon = await fetch(`${endpoint}/${b}/${key}`);
    await s3.send(new DeleteObjectCommand({ Bucket: b, Key: key }));
    const priv = anon.status === 400 || anon.status === 401 || anon.status === 403;
    console.log(`✓ ${b}: write, read${body === "ok" ? "" : " (MISMATCH)"}, delete OK; stranger without keys gets ${anon.status} ${priv ? "(private ✓)" : "(NOT PRIVATE ✗)"}`);
    if (!priv || body !== "ok") ok = false;
  } catch (e) {
    ok = false;
    console.log(`✗ ${b}: ${e.name}: ${String(e.message).slice(0, 160)}`);
  }
}

for (const b of browserUpload) {
  try {
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: b,
        CORSConfiguration: { CORSRules: [{ AllowedOrigins: origins, AllowedMethods: ["PUT", "GET", "HEAD"], AllowedHeaders: ["content-type"], ExposeHeaders: ["ETag"], MaxAgeSeconds: 3600 }] },
      }),
    );
    const cors = await s3.send(new GetBucketCorsCommand({ Bucket: b }));
    console.log(`✓ ${b}: browser upload rule set for ${cors.CORSRules?.[0]?.AllowedOrigins?.join(", ")}`);
  } catch (e) {
    ok = false;
    console.log(`✗ ${b}: could not set the browser upload rule (${e.name}). The token may lack bucket-settings permission.`);
  }
}
console.log(ok ? "All good." : "Some checks failed (see above).");
process.exit(ok ? 0 : 1);
