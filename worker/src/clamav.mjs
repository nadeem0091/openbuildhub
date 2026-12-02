// Talks to clamd over TCP (INSTREAM). The file is streamed; nothing is executed.
import { createReadStream } from "node:fs";
import { connect } from "node:net";

const HOST = process.env.CLAMD_HOST ?? "clamav";
const PORT = Number(process.env.CLAMD_PORT ?? 3310);

function talk(write, timeoutMs) {
  return new Promise((resolve, reject) => {
    const sock = connect(PORT, HOST);
    let out = "";
    sock.setTimeout(timeoutMs, () => sock.destroy(new Error("clamd timed out")));
    sock.on("data", (d) => (out += d.toString()));
    sock.on("end", () => resolve(out.replace(/\0/g, "").trim()));
    sock.on("error", reject);
    sock.on("connect", () => write(sock).catch((e) => sock.destroy(e)));
  });
}

export async function clamVersion() {
  return talk(async (s) => s.write("zVERSION\0"), 10_000);
}

/** Returns { verdict: 'clean'|'malicious'|'error', signature?, raw } */
export async function clamScan(path) {
  const raw = await talk(async (sock) => {
    sock.write("zINSTREAM\0");
    for await (const chunk of createReadStream(path, { highWaterMark: 64 * 1024 })) {
      const len = Buffer.alloc(4);
      len.writeUInt32BE(chunk.length);
      if (!sock.write(Buffer.concat([len, chunk]))) await new Promise((r) => sock.once("drain", r));
    }
    sock.write(Buffer.alloc(4)); // zero-length chunk ends the stream
  }, 10 * 60_000);
  if (/: OK$/.test(raw)) return { verdict: "clean", raw };
  const found = raw.match(/: (.+) FOUND$/);
  if (found) return { verdict: "malicious", signature: found[1], raw };
  return { verdict: "error", raw }; // e.g. size limit exceeded → a human looks at it
}
