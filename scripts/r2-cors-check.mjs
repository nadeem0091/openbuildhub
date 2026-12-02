// Reports the CORS rule stored on the upload buckets and tests a browser preflight. Never prints keys.
import { readFileSync } from "node:fs";
import { S3Client, GetBucketCorsCommand } from "@aws-sdk/client-s3";
const env = Object.fromEntries(readFileSync(new URL("../.env.local", import.meta.url), "utf8").replace(/^﻿/, "").split(/\r?\n/).filter((l) => /^[A-Z0-9_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const endpoint = `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`;
const s3 = new S3Client({ region: "auto", endpoint, credentials: { accessKeyId: env.R2_ACCESS_KEY_ID, secretAccessKey: env.R2_SECRET_ACCESS_KEY } });
for (const b of ["obh-quarantine", "obh-media"]) {
  try {
    const c = await s3.send(new GetBucketCorsCommand({ Bucket: b }));
    console.log(`${b}: stored rule ->`, JSON.stringify(c.CORSRules));
  } catch (e) {
    console.log(`${b}: cannot read stored rule (${e.name})`);
  }
  const r = await fetch(`${endpoint}/${b}/cors-check.bin`, { method: "OPTIONS", headers: { Origin: "http://localhost:3000", "Access-Control-Request-Method": "PUT", "Access-Control-Request-Headers": "content-type" } });
  console.log(`${b}: preflight ${r.status}, allow-origin=${r.headers.get("access-control-allow-origin")}, methods=${r.headers.get("access-control-allow-methods")}`);
}
