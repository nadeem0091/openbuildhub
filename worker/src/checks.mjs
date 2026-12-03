// Static checks. Files are only READ — never opened by a program, never run.
import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { createGunzip } from "node:zlib";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { listZip } from "./zip.mjs";

export async function sha256(path) {
  const h = createHash("sha256");
  for await (const c of createReadStream(path)) h.update(c);
  return h.digest("hex");
}

/** What the bytes really are (magic numbers), independent of the file name. */
export async function detectType(path, size) {
  const fh = await open(path, "r");
  try {
    const head = Buffer.alloc(Math.min(size, 8192));
    await fh.read(head, 0, head.length, 0);
    const tail = Buffer.alloc(Math.min(size, 512));
    await fh.read(tail, 0, tail.length, size - tail.length);
    const starts = (...bytes) => bytes.every((b, i) => head[i] === b);
    const text = (s) => head.toString("latin1", 0, s.length) === s;
    if (text("MZ")) return "pe";
    if (starts(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1)) return "ole";
    if (text("Cr24")) return "crx";
    if (text("PK\x03\x04") || text("PK\x05\x06")) return "zip";
    if (starts(0x1f, 0x8b)) return "gzip";
    if (text("%PDF-")) return "pdf";
    if (starts(0x7f, 0x45, 0x4c, 0x46)) return "elf";
    if (text("!<arch>\ndebian")) return "deb";
    if (starts(0xed, 0xab, 0xee, 0xdb)) return "rpm";
    if (text("xar!")) return "xar";
    if (tail.length === 512 && tail.toString("latin1", 0, 4) === "koly") return "dmg";
    if (!head.includes(0)) return "text";
    return "unknown";
  } finally {
    await fh.close();
  }
}

const EXPECTED = {
  exe: ["pe"], msi: ["ole"], zip: ["zip"], apk: ["zip"], crx: ["crx"], "tar.gz": ["gzip"], pdf: ["pdf"],
  appimage: ["elf"], deb: ["deb"], rpm: ["rpm"], pkg: ["xar"], dmg: ["dmg"], md: ["text"], json: ["text"],
};

export async function typeCheck(path, size, ext) {
  const type = await detectType(path, size);
  // known types must match exactly; any other type is fine unless it is secretly a program
  const ok = EXPECTED[ext] ? EXPECTED[ext].includes(type) : !["pe", "elf", "ole"].includes(type) || ["dll", "so", "com", "run", "doc", "xls", "ppt"].includes(ext);
  const details = { detected: type, extension: ext };
  if (ok && ext === "json") {
    try {
      JSON.parse(await (await import("node:fs/promises")).readFile(path, "utf8"));
    } catch {
      return { type, result: { scanner: "file-type", verdict: "suspicious", details: { ...details, reason: "invalid_json" } } };
    }
  }
  return { type, result: { scanner: "file-type", verdict: ok ? "clean" : "suspicious", details: ok ? details : { ...details, reason: "type_mismatch" } } };
}

// programs inside an archive mean a human should look (except kinds that ship programs)
const WINDOWS_PROGRAMS = /\.(exe|dll|scr|com|msi|msp|lnk|hta|cpl|sys|pif)$/i;
const DOUBLE_EXT = /\.(pdf|docx?|xlsx?|jpe?g|png|txt|mp4|mp3)\.(exe|scr|com|bat|cmd|js|vbs|lnk|ps1)$/i;
const SHIPS_PROGRAMS = new Set(["desktop", "ai"]);
const LIMITS = { entries: 20000, unpacked: 4 * 1024 ** 3, ratio: 100 };

export async function archiveCheck(path, size, type, kinds) {
  if (type === "zip" || type === "crx") {
    const zip = await listZip(path, size);
    if (!zip) return { scanner: "archive", verdict: "suspicious", details: { reason: "unreadable_archive" } };
    if (zip.tooMany) return { scanner: "archive", verdict: "suspicious", details: { reason: "too_many_entries" } };
    const unpacked = zip.entries.reduce((s, e) => s + e.size, 0);
    const details = { entries: zip.entries.length, unpacked_bytes: unpacked };
    const reasons = [];
    if (zip.entries.length > LIMITS.entries) reasons.push("too_many_entries");
    if (unpacked > LIMITS.unpacked || unpacked / Math.max(size, 1) > LIMITS.ratio) reasons.push("zip_bomb");
    if (zip.entries.some((e) => e.encrypted)) reasons.push("encrypted_entries");
    if (zip.entries.some((e) => e.name.includes("..") || e.name.startsWith("/") || /^[a-z]:/i.test(e.name))) reasons.push("unsafe_paths");
    const doubles = zip.entries.filter((e) => DOUBLE_EXT.test(e.name)).map((e) => e.name).slice(0, 5);
    if (doubles.length) reasons.push("disguised_programs");
    const programs = zip.entries.filter((e) => WINDOWS_PROGRAMS.test(e.name)).map((e) => e.name);
    if (programs.length) {
      details.programs = programs.slice(0, 10);
      if (!kinds.some((k) => SHIPS_PROGRAMS.has(k))) reasons.push("contains_programs");
    }
    if (doubles.length) details.disguised = doubles;
    return { scanner: "archive", verdict: reasons.length ? "suspicious" : "clean", details: reasons.length ? { ...details, reasons } : details };
  }
  if (type === "gzip") {
    // count unpacked bytes without keeping them; stop at the bomb limit
    let total = 0;
    const max = Math.min(LIMITS.unpacked, size * LIMITS.ratio);
    try {
      await new Promise((resolve, reject) => {
        const gz = createGunzip();
        const src = createReadStream(path);
        gz.on("data", (c) => {
          total += c.length;
          if (total > max) { src.destroy(); gz.destroy(); resolve(); }
        });
        gz.on("end", resolve);
        gz.on("error", reject);
        src.on("error", reject);
        src.pipe(gz);
      });
    } catch {
      return { scanner: "archive", verdict: "suspicious", details: { reason: "unreadable_archive" } };
    }
    return { scanner: "archive", verdict: total > max ? "suspicious" : "clean", details: total > max ? { reason: "zip_bomb" } : { unpacked_bytes: total } };
  }
  return null;
}

/** Windows Authenticode signature (EXE/MSI) via osslsigncode. Unsigned is allowed, a broken signature is not. */
export function authenticode(path) {
  return new Promise((resolve) => {
    execFile("osslsigncode", ["verify", "-in", path], { timeout: 120_000, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      const out = `${stdout}\n${stderr}`;
      if (err?.code === "ENOENT") return resolve({ result: { scanner: "authenticode", verdict: "skipped", details: { reason: "tool_missing" } } });
      if (/No signature found/i.test(out)) return resolve({ result: { scanner: "authenticode", verdict: "clean", details: { signed: false } } });
      const subject = out.match(/Subject:\s*(.+)/)?.[1]?.trim() ?? null;
      const cn = subject?.match(/CN\s*=\s*([^,/]+)/)?.[1]?.trim() ?? subject;
      if (/Signature verification: ok/i.test(out)) return resolve({ signer: cn, result: { scanner: "authenticode", verdict: "clean", details: { signed: true, signer: cn } } });
      resolve({ signer: null, result: { scanner: "authenticode", verdict: "suspicious", details: { signed: true, reason: "signature_invalid", signer: cn } } });
    });
  });
}

/** Known-malware lookup by hash. Needs a free Auth-Key from auth.abuse.ch; skipped without one. */
export async function malwareBazaar(hash) {
  const key = process.env.MALWAREBAZAAR_KEY;
  if (!key) return { scanner: "malwarebazaar", verdict: "skipped", details: { reason: "no_api_key" } };
  try {
    const res = await fetch("https://mb-api.abuse.ch/api/v1/", {
      method: "POST",
      headers: { "Auth-Key": key, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ query: "get_info", hash }),
      signal: AbortSignal.timeout(20_000),
    });
    const json = await res.json();
    if (json.query_status === "ok") {
      const d = json.data?.[0] ?? {};
      return { scanner: "malwarebazaar", verdict: "malicious", details: { signature: d.signature ?? null, tags: d.tags ?? [] } };
    }
    if (json.query_status === "hash_not_found") return { scanner: "malwarebazaar", verdict: "clean", details: {} };
    return { scanner: "malwarebazaar", verdict: "skipped", details: { reason: String(json.query_status ?? res.status) } };
  } catch (e) {
    return { scanner: "malwarebazaar", verdict: "skipped", details: { reason: "unreachable" } };
  }
}
