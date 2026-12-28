#!/usr/bin/env node
/**
 * Backup database via Supabase CLI (pg_dump di container, tanpa perlu Postgres terpasang).
 * Perlu `supabase` CLI di PATH (https://supabase.com/docs/guides/cli).
 *
 *   pnpm db:backup                      → database lokal
 *   pnpm db:backup -- --db-url "$URL"   → produksi (connection string dari Dashboard → Connect)
 *   pnpm db:backup -- --keep 14         → simpan 14 backup terakhir (default 10)
 *
 * Hasil: backups/<waktu>/{roles,schema,data}.sql. Folder backups/ di-.gitignore — simpan salinan
 * di penyimpanan terenkripsi terpisah. Pulihkan: psql "$URL" -f roles.sql -f schema.sql -f data.sql
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const dbUrl = opt("--db-url") ?? process.env.BACKUP_DB_URL;
const keep = Number(opt("--keep") ?? 10);
const target = dbUrl ? ["--db-url", dbUrl] : ["--local"];

const stamp = new Date().toISOString().replace(/[:T]/g, "-").slice(0, 16);
const dir = join("backups", stamp);
mkdirSync(dir, { recursive: true });

const steps = [
  ["roles.sql", ["--role-only"]],
  ["schema.sql", []],
  ["data.sql", ["--data-only", "--use-copy"]],
];
for (const [file, extra] of steps) {
  process.stdout.write(`• ${file} … `);
  const r = spawnSync("supabase", ["db", "dump", ...target, ...extra, "-f", join(dir, file)], {
    stdio: ["ignore", "ignore", "pipe"],
    encoding: "utf8",
  });
  if (r.status !== 0) {
    console.error(`gagal\n${r.stderr}`);
    process.exit(1);
  }
  process.stdout.write(`${(statSync(join(dir, file)).size / 1024).toFixed(0)} KB\n`);
}

const all = readdirSync("backups")
  .filter((d) => statSync(join("backups", d)).isDirectory())
  .sort();
for (const old of all.slice(0, Math.max(0, all.length - keep)))
  rmSync(join("backups", old), { recursive: true });
process.stdout.write(
  `${`✓ Backup tersimpan di ${dir} (menyimpan ${Math.min(all.length, keep)} terakhir)`}\n`,
);
