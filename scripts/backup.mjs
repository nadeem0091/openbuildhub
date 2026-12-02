// Backup of the ONLINE database to your laptop (the free Supabase plan has no downloadable backups).
// Run weekly:  node scripts/backup.mjs
// Needs: `npx supabase login` and `npx supabase link` done once (BEGINNER_GUIDE §G).
// Writes backups/<date>/schema.sql and data.sql. The backups/ folder is never uploaded to GitHub.
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";

const day = new Date().toISOString().slice(0, 10);
const dir = join("backups", day);
mkdirSync(dir, { recursive: true });

const run = (args) => execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["supabase", "db", "dump", "--linked", ...args], { stdio: "inherit", shell: process.platform === "win32" });

console.log(`Saving the online database to ${dir} …`);
run(["-f", join(dir, "schema.sql")]);
run(["--data-only", "--use-copy", "-f", join(dir, "data.sql")]);
for (const f of ["schema.sql", "data.sql"]) console.log(`  ${f}: ${(statSync(join(dir, f)).size / 1024).toFixed(0)} KB`);
console.log("Done. Keep a copy somewhere safe too (e.g. a USB drive or Google Drive). It contains members' emails: don't share it.");
