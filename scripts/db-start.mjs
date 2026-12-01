// Starts the local Supabase stack with the secrets from supabase/.env loaded.
// Supabase CLI 3 no longer reads that file by itself, so env(...) values in
// supabase/config.jsonc (Google keys, Turnstile secret) would stay empty.
// Usage: npm run db:start   (values are never printed)
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const file = new URL("../supabase/.env", import.meta.url);
const env = { ...process.env };
if (existsSync(file)) {
  for (const line of readFileSync(file, "utf8").replace(/^﻿/, "").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trimStart().startsWith("#")) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}
const args = process.argv.slice(2);
const r = spawnSync("npx", ["supabase", args[0] ?? "start", ...args.slice(1)], { stdio: "inherit", env, shell: process.platform === "win32" });
process.exit(r.status ?? 1);
