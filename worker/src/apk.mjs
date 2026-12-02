// Finds the signing certificate of an Android APK (v3, v2, then v1 scheme).
import { X509Certificate } from "node:crypto";
import { listZip, readApkSigningBlock, readEntry } from "./zip.mjs";

const V2 = 0x7109871a;
const V3 = 0xf05368c0;

/** First certificate of the first signer in a v2/v3 block (length-prefixed, little-endian). */
function certFromSchemeBlock(value) {
  try {
    const lp = (b, o) => b.subarray(o + 4, o + 4 + b.readUInt32LE(o));
    const signers = lp(value, 0);
    const signer = lp(signers, 0);
    const signedData = lp(signer, 0);
    const digests = lp(signedData, 0);
    const certs = lp(signedData, 4 + digests.length);
    return Buffer.from(lp(certs, 0));
  } catch {
    return null;
  }
}

// --- tiny DER walker for the v1 PKCS#7 signature file (META-INF/*.RSA|DSA|EC) ---
function tlv(b, pos) {
  const tag = b[pos];
  let len = b[pos + 1];
  let hdr = 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[pos + 2 + i];
    hdr = 2 + n;
  }
  return { tag, start: pos, body: pos + hdr, end: pos + hdr + len };
}
function children(b, node) {
  const out = [];
  for (let p = node.body; p < node.end; ) {
    const c = tlv(b, p);
    out.push(c);
    p = c.end;
  }
  return out;
}
function certFromPkcs7(der) {
  try {
    const ci = tlv(der, 0); // ContentInfo
    const explicit = children(der, ci)[1]; // [0]
    const signedData = children(der, explicit)[0];
    const certSet = children(der, signedData).find((c) => c.tag === 0xa0); // [0] certificates
    const first = children(der, certSet)[0];
    return Buffer.from(der.subarray(first.start, first.end));
  } catch {
    return null;
  }
}

/** Returns { scheme, sha256, subject } or null when no signature can be read. */
export async function apkSigner(path, size) {
  const zip = await listZip(path, size);
  if (!zip) return null;
  let der = null;
  let scheme = null;
  const block = await readApkSigningBlock(path, zip.base, zip.cdOffset).catch(() => null);
  if (block?.has(V3)) { der = certFromSchemeBlock(block.get(V3)); scheme = "v3"; }
  if (!der && block?.has(V2)) { der = certFromSchemeBlock(block.get(V2)); scheme = "v2"; }
  if (!der) {
    const sig = zip.entries.find((e) => /^META-INF\/[^/]+\.(RSA|DSA|EC)$/i.test(e.name));
    const raw = sig && (await readEntry(path, zip.base, sig));
    if (raw) { der = certFromPkcs7(raw); scheme = "v1"; }
  }
  if (!der) return null;
  try {
    const cert = new X509Certificate(der);
    return { scheme, sha256: cert.fingerprint256.replaceAll(":", "").toLowerCase(), subject: cert.subject.replaceAll("\n", ", ") };
  } catch {
    return null;
  }
}
