#!/usr/bin/env node
/**
 * Menulis konfigurasi privat database (private.app_config) yang dipakai trigger notifikasi
 * dan RPC log error: URL webhook + rahasia internal (harus sama dengan INTERNAL_API_SECRET).
 *
 *   pnpm db:config                 → tulis ke database lokal (Docker) — jalankan lagi setelah db:reset
 *   pnpm db:config -- --print      → cetak SQL saja (tempel di Supabase Dashboard → SQL Editor untuk produksi)
 *
 * Env: INTERNAL_API_SECRET (wajib), NOTIFY_WEBHOOK_URL (default: Next lokal dilihat dari Docker).
 */
import { spawnSync } from "node:child_process";

const secret = process.env.INTERNAL_API_SECRET;
if (!secret || secret.length < 16) {
  console.error("INTERNAL_API_SECRET belum diisi (minimal 16 karakter). Lihat .env.example.");
  process.exit(1);
}
const url = process.env.NOTIFY_WEBHOOK_URL || "http://host.docker.internal:3000/api/internal/notify";
const lit = (s) => `'${s.replace(/'/g, "''")}'`;
const sql = `insert into private.app_config (key, value) values
  ('internal_secret', ${lit(secret)}),
  ('notify_webhook_url', ${lit(url)})
on conflict (key) do update set value = excluded.value;`;

if (process.argv.includes("--print")) {
  process.stdout.write(`${sql}\n`);
  process.exit(0);
}
const r = spawnSync(
  "docker",
  [
    "exec",
    "-i",
    "supabase_db_ivet-academic",
    "psql",
    "-U",
    "postgres",
    "-d",
    "postgres",
    "-v",
    "ON_ERROR_STOP=1",
  ],
  { input: sql, encoding: "utf8" },
);
if (r.status !== 0) {
  console.error(r.stderr || "Gagal menulis konfigurasi (apakah `pnpm db:start` sudah jalan?)");
  process.exit(1);
}
process.stdout.write(`✓ app_config lokal diperbarui (webhook: ${url})\n`);
