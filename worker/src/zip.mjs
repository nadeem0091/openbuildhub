// Minimal, read-only ZIP reader (central directory only). Never extracts to disk.
import { open } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";

const u16 = (b, o) => b.readUInt16LE(o);
const u32 = (b, o) => b.readUInt32LE(o);
const u64 = (b, o) => Number(b.readBigUInt64LE(o));

async function readAt(fh, pos, len) {
  const buf = Buffer.alloc(len);
  const { bytesRead } = await fh.read(buf, 0, len, pos);
  return buf.subarray(0, bytesRead);
}

/**
 * Lists the entries of a ZIP (also APK, and CRX which has a header in front).
 * Returns null when the file is not a readable ZIP.
 */
export async function listZip(path, fileSize) {
  const fh = await open(path, "r");
  try {
    const tailLen = Math.min(fileSize, 65557);
    const tail = await readAt(fh, fileSize - tailLen, tailLen);
    let e = -1;
    for (let i = tail.length - 22; i >= 0; i--) if (u32(tail, i) === 0x06054b50) { e = i; break; }
    if (e < 0) return null;
    const eocdPos = fileSize - tailLen + e;
    let count = u16(tail, e + 10);
    let cdSize = u32(tail, e + 12);
    let cdOffset = u32(tail, e + 16);
    let zip64 = false;
    if (count === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
      // ZIP64: the locator sits just before the end record
      const loc = await readAt(fh, eocdPos - 20, 20);
      if (u32(loc, 0) !== 0x07064b50) return null;
      const rec = await readAt(fh, u64(loc, 8), 56);
      if (u32(rec, 0) !== 0x06064b50) return null;
      count = u64(rec, 32);
      cdSize = u64(rec, 40);
      cdOffset = u64(rec, 48);
      zip64 = true;
    }
    // data placed before the archive (CRX header) shifts every offset
    const base = (zip64 ? eocdPos - 76 : eocdPos) - cdSize - cdOffset;
    if (base < 0 || cdSize > 64 * 1024 * 1024 || count > 200000) return { entries: [], tooMany: true, base: 0, cdOffset };
    const cd = await readAt(fh, base + cdOffset, cdSize);
    const entries = [];
    let p = 0;
    while (p + 46 <= cd.length && u32(cd, p) === 0x02014b50) {
      const flags = u16(cd, p + 8);
      const method = u16(cd, p + 10);
      let csize = u32(cd, p + 20);
      let usize = u32(cd, p + 24);
      const nlen = u16(cd, p + 28);
      const xlen = u16(cd, p + 30);
      const clen = u16(cd, p + 32);
      let offset = u32(cd, p + 42);
      const name = cd.toString("utf8", p + 46, p + 46 + nlen);
      // ZIP64 extra field holds the real sizes when the short ones are maxed out
      let x = p + 46 + nlen;
      const xend = x + xlen;
      while (x + 4 <= xend) {
        const id = u16(cd, x);
        const sz = u16(cd, x + 2);
        if (id === 0x0001) {
          let q = x + 4;
          if (usize === 0xffffffff) { usize = u64(cd, q); q += 8; }
          if (csize === 0xffffffff) { csize = u64(cd, q); q += 8; }
          if (offset === 0xffffffff) { offset = u64(cd, q); }
        }
        x += 4 + sz;
      }
      entries.push({ name, method, compressed: csize, size: usize, offset, encrypted: Boolean(flags & 1) });
      p += 46 + nlen + xlen + clen;
    }
    return { entries, tooMany: false, base, cdOffset };
  } finally {
    await fh.close();
  }
}

/** Reads one small entry into memory (max 2 MB). */
export async function readEntry(path, base, entry) {
  if (entry.size > 2 * 1024 * 1024 || entry.compressed > 2 * 1024 * 1024) return null;
  const fh = await open(path, "r");
  try {
    const lh = await readAt(fh, base + entry.offset, 30);
    if (u32(lh, 0) !== 0x04034b50) return null;
    const start = base + entry.offset + 30 + u16(lh, 26) + u16(lh, 28);
    const raw = await readAt(fh, start, entry.compressed);
    if (entry.method === 0) return raw;
    if (entry.method === 8) return inflateRawSync(raw, { maxOutputLength: 2 * 1024 * 1024 });
    return null;
  } finally {
    await fh.close();
  }
}

/** Reads the APK Signing Block (v2/v3) that sits right before the central directory. */
export async function readApkSigningBlock(path, base, cdOffset) {
  const fh = await open(path, "r");
  try {
    const end = base + cdOffset;
    if (end < 32) return null;
    const footer = await readAt(fh, end - 24, 24);
    if (footer.toString("latin1", 8, 24) !== "APK Sig Block 42") return null;
    const size = u64(footer, 0);
    if (size > 16 * 1024 * 1024 || size < 24) return null;
    const block = await readAt(fh, end - size - 8, size + 8);
    const pairs = new Map();
    let p = 8;
    while (p + 12 <= block.length - 24) {
      const len = u64(block, p);
      const id = u32(block, p + 8);
      pairs.set(id, block.subarray(p + 12, p + 8 + len));
      p += 8 + len;
    }
    return pairs;
  } finally {
    await fh.close();
  }
}
