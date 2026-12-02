// OpenBuild Hub scanner worker.
// Takes one queued file at a time, checks it in a temp folder, records the results,
// and moves clean files from quarantine to the approved bucket. Never runs any file.
import { createWriteStream } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir, hostname } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { createClient } from "@supabase/supabase-js";
import { CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { clamScan, clamVersion } from "./clamav.mjs";
import { apkSigner } from "./apk.mjs";
import { archiveCheck, authenticode, malwareBazaar, sha256, typeCheck } from "./checks.mjs";

const need = (k) => process.env[k] || (console.error(`missing ${k}`), process.exit(1));
const db = createClient(need("SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
const s3 = new S3Client({
  region: "auto",
  endpoint: `https://${need("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: need("R2_ACCESS_KEY_ID"), secretAccessKey: need("R2_SECRET_ACCESS_KEY") },
});
const BUCKET = { quarantine: process.env.R2_QUARANTINE_BUCKET ?? "obh-quarantine", approved: process.env.R2_APPROVED_BUCKET ?? "obh-approved" };
const WORKER = `${hostname()}-${process.pid}`;
const IDLE_MS = Number(process.env.POLL_MS ?? 5000);

const log = (msg, extra = {}) => console.log(JSON.stringify({ t: new Date().toISOString(), msg, ...extra }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let stopping = false;
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { stopping = true; log("stopping after the current file"); });

function overallOf(results) {
  const v = results.map((r) => r.verdict);
  if (v.includes("malicious")) return "malicious";
  if (v.includes("suspicious")) return "suspicious";
  if (v.includes("error")) return "error";
  return "clean";
}

async function rpc(name, args) {
  const { data, error } = await db.rpc(name, args);
  if (error) throw new Error(`${name}: ${error.message}`);
  return data;
}

async function scanOne(job, dir) {
  const path = join(dir, "file.bin");
  let body;
  let alreadyApproved = false; // a moderator approved it while scanning was off: scan it where it is now
  try {
    try {
      ({ Body: body } = await s3.send(new GetObjectCommand({ Bucket: BUCKET.quarantine, Key: job.storage_key })));
    } catch (e) {
      if (e?.name !== "NoSuchKey") throw e;
      ({ Body: body } = await s3.send(new GetObjectCommand({ Bucket: BUCKET.approved, Key: job.storage_key })));
      alreadyApproved = true;
    }
  } catch (e) {
    if (e?.name === "NoSuchKey") {
      // the browser never finished the upload: nothing to scan, a human decides
      const results = [{ scanner: "storage", verdict: "error", details: { reason: "file_missing" } }];
      return { decision: await rpc("complete_scan", { job: job.job_id, fid: job.file_id, sha: "0".repeat(64), measured_size: 0, file_type: "missing", overall: "error", results }), results };
    }
    throw e;
  }
  await pipeline(body, createWriteStream(path));
  const size = (await stat(path)).size;
  const hash = await sha256(path);
  const results = [];
  let signer = null;
  let apk = null;

  // 1. hashes we already blocked
  const { data: blocked } = await db.from("blocked_hashes").select("reason").eq("sha256", hash).maybeSingle();
  results.push({ scanner: "blocklist", verdict: blocked ? "malicious" : "clean", details: blocked ? { reason: blocked.reason } : {} });

  // 2. size the browser promised vs. what arrived
  results.push({ scanner: "size", verdict: size === Number(job.declared_size) ? "clean" : "suspicious", details: { declared: Number(job.declared_size), measured: size } });

  // 3. real file type
  const { type, result: typeResult } = await typeCheck(path, size, job.extension);
  results.push(typeResult);

  // 4. archives: bombs, hidden programs, unsafe paths
  const arch = await archiveCheck(path, size, type, job.kinds ?? []);
  if (arch) results.push(arch);

  // 5. antivirus
  try {
    const clam = await clamScan(path);
    results.push({ scanner: "clamav", version: await clamVersion().catch(() => null), verdict: clam.verdict, details: clam.signature ? { signature: clam.signature } : clam.verdict === "error" ? { reason: clam.raw.slice(0, 200) } : {} });
  } catch (e) {
    throw new Error(`clamav unavailable: ${e.message}`); // retried later, never skipped
  }

  // 6. known-malware database
  results.push(await malwareBazaar(hash));

  // 7. program signatures
  if (type === "pe" || type === "ole") {
    const a = await authenticode(path);
    signer = a.signer ?? null;
    results.push(a.result);
  }
  if (job.extension === "apk") {
    apk = await apkSigner(path, size).catch(() => null);
    if (!apk) {
      results.push({ scanner: "apk-signature", verdict: "suspicious", details: { reason: "no_signature" } });
    } else {
      // a different signing key than earlier approved versions = possible takeover
      const { data: prev } = await db.from("product_files").select("apk_cert_sha256")
        .eq("product_id", job.product_id).eq("approval_status", "approved").not("apk_cert_sha256", "is", null).neq("id", job.file_id);
      const changed = (prev ?? []).some((p) => p.apk_cert_sha256 !== apk.sha256);
      results.push({ scanner: "apk-signature", verdict: changed ? "suspicious" : "clean", details: { scheme: apk.scheme, cert_sha256: apk.sha256, subject: apk.subject, ...(changed && { reason: "signer_changed" }) } });
      signer = apk.subject.match(/CN=([^,]+)/)?.[1] ?? null;
    }
  }

  const overall = overallOf(results);
  const decision = await rpc("complete_scan", {
    job: job.job_id, fid: job.file_id, sha: hash, measured_size: size, file_type: type, overall, results,
    apk_pkg: null, apk_cert: apk?.sha256 ?? null, signer,
  });
  if (decision === "approve" && !alreadyApproved) {
    await s3.send(new CopyObjectCommand({ Bucket: BUCKET.approved, Key: job.storage_key, CopySource: `${BUCKET.quarantine}/${encodeURIComponent(job.storage_key)}` }));
    await rpc("promote_file", { fid: job.file_id });
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET.quarantine, Key: job.storage_key }));
  }
  return { decision, overall, results };
}

async function main() {
  log("scanner started", { worker: WORKER, clamav: await clamVersion().catch((e) => `not ready: ${e.message}`) });
  while (!stopping) {
    let job;
    try {
      job = (await rpc("claim_scan_job", { worker: WORKER }))?.[0];
    } catch (e) {
      log("cannot reach the database", { error: e.message });
      await sleep(IDLE_MS * 3);
      continue;
    }
    if (!job) { await sleep(IDLE_MS); continue; }
    const dir = await mkdtemp(join(tmpdir(), "scan-"));
    const started = Date.now();
    try {
      const out = await scanOne(job, dir);
      log("scanned", { file: job.file_id, decision: out.decision, overall: out.overall, ms: Date.now() - started, verdicts: Object.fromEntries(out.results.map((r) => [r.scanner, r.verdict])) });
    } catch (e) {
      log("scan failed, will retry", { file: job.file_id, attempt: job.attempts, error: e.message });
      await rpc("fail_scan_job", { job: job.job_id, err: e.message }).catch((err) => log("could not record failure", { error: err.message }));
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
  log("stopped");
}

main();
