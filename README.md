# Nexora Academic

Portal Akademik & Learning Management System **Nexora Institute of Technology**: KRS daring, KHS & transkrip, perkuliahan (materi, tugas, kuis, forum), absensi QR, EDOM, kartu ujian, dan panel BAAK.

| Dokumen | Isi |
|---|---|
| [PRD.md](PRD.md) | Kebutuhan produk, sitemap, user flow, skema database Supabase |
| [Skill.md](Skill.md) | Design system: warna, tipografi, motion, ikon, komponen |
| [Agent.md](Agent.md) | Aturan arsitektur, keamanan, RLS, panduan AI coding |
| [Task.md](Task.md) | Checklist pengerjaan per fase |
| [AGENTS.md](AGENTS.md) | Catatan otomatis Next.js 16 untuk AI agent (jangan dihapus) |

## Stack

Next.js 16.5 (App Router, Cache Components, Turbopack) · React 19 · TypeScript strict · Tailwind CSS v4 · shadcn/ui (Radix, ikon Remix) · Motion · Supabase (Postgres + RLS, Auth, Storage, Realtime, pg_net) · Zod · React PDF · Nodemailer · Web Push.

## Prasyarat

- Node.js ≥ 20 (dikembangkan dengan 24)
- pnpm 12 (`corepack enable`)
- Docker Desktop (untuk Supabase lokal) dan [Supabase CLI](https://supabase.com/docs/guides/cli)

## Menjalankan secara lokal

```bash
pnpm install
cp .env.example .env.local     # isi kunci Supabase dari `supabase status`
pnpm db:start                  # Supabase lokal + migrasi + seed demo
pnpm db:config                 # tulis rahasia internal & URL webhook ke database (ulangi setelah db:reset)
pnpm dev                       # http://localhost:3000
```

Email lokal (reset password & notifikasi) tidak benar-benar terkirim: buka Mailpit di http://127.0.0.1:57324.

## Script

| Perintah | Fungsi |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Pengembangan, build produksi, jalankan build |
| `pnpm lint` / `pnpm lint:fix` | ESLint |
| `pnpm typecheck` | Generate route types + `tsc --noEmit` |
| `pnpm format` / `pnpm format:check` | Prettier |
| `pnpm test` / `pnpm test:watch` | Unit & komponen test (Vitest) |
| `pnpm test:e2e` | E2E (Playwright; jalankan `pnpm exec playwright install` sekali) |
| `pnpm db:start` / `db:stop` / `db:reset` | Supabase lokal |
| `pnpm db:types` | Generate `src/types/database.types.ts` |
| `pnpm db:test` | Test RLS & RPC (pgTAP) |
| `pnpm db:config` | Tulis `private.app_config` (rahasia internal + URL webhook); `-- --print` untuk SQL produksi |
| `pnpm db:backup` | Backup roles/schema/data ke `backups/<waktu>/`; `-- --db-url "<url>"` untuk produksi |

## Deploy produksi (Supabase + Vercel)

1. **Supabase** — buat project baru (region Singapura), lalu dari folder proyek:
   ```bash
   supabase login
   supabase link --project-ref <ref>
   supabase db push            # hanya migrasi — seed demo TIDAK ikut ke produksi
   ```
   Di Dashboard:
   - **Auth → URL Configuration**: Site URL `https://<domain>`, Redirect URL `https://<domain>/auth/callback`.
   - **Auth → SMTP**: isi SMTP penyedia email (Resend/Brevo/SendGrid/Workspace). Tanpa ini email reset password dibatasi ketat oleh Supabase.
   - **Auth → Email Templates**: salin isi `supabase/templates/*.html` (berbahasa Indonesia).
   - **Auth → Sign In / Providers**: matikan pendaftaran mandiri (akun dibuat BAAK).
2. **Akun admin pertama** — Dashboard → Authentication → Add user (email kampus), lalu di SQL Editor:
   `update public.profiles set role = 'admin' where email = '<email>';`
   Akun lain dibuat/diimpor dari menu **Pengguna**.
3. **Vercel** — import repo, framework Next.js, lalu isi Environment Variables sesuai `.env.example`:
   `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
   `NEXT_PUBLIC_DEMO_MODE=false`, `INTERNAL_API_SECRET`, `SMTP_*`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
4. **Hubungkan database → aplikasi** (notifikasi email/push & log error): jalankan
   `INTERNAL_API_SECRET=<sama dengan Vercel> NOTIFY_WEBHOOK_URL=https://<domain>/api/internal/notify pnpm db:config -- --print`
   lalu tempel SQL yang dicetak ke SQL Editor Supabase.
5. **Pantau** — uptime monitor ke `https://<domain>/api/health` (200 = aplikasi & database hidup). Error server dan browser tercatat di **Admin → Log Aktivitas → Error sistem** (60 hari).
6. **Backup** — selain backup harian bawaan Supabase (paket berbayar), jalankan `pnpm db:backup -- --db-url "<connection string>"` berkala dan simpan hasilnya di penyimpanan terenkripsi.

## Fitur v3 (ringkas)

- **Aturan Akademik** (`/admin/aturan`): skala nilai huruf, batas SKS per IPS, syarat hadir ujian, ambang EDOM — nilai berjalan dihitung ulang otomatis.
- **EDOM**: kuesioner 10 butir anonim; dosen hanya melihat agregat setelah responden ≥ ambang.
- **Kartu ujian UTS/UAS** (PDF) dengan kelayakan kehadiran per mata kuliah.
- **Notifikasi email & Web Push**: trigger database → `/api/internal/notify` (dijaga rahasia internal, tanpa service role).
- **PWA**: manifest, ikon, service worker (halaman offline + push). Data akademik sengaja tidak di-cache.
- **Log Aktivitas** (`/admin/log`): jejak audit + error aplikasi; `/api/health` untuk uptime.

## Aset brand

Logo Nexora disimpan di `public/brand/logo-nexora.png` dan dipakai apa adanya (jangan digambar ulang). Ikon aplikasi: `src/app/icon.png`, `apple-icon.png`, dan `public/icons/*` (hasil resize logo yang sama); gambar pratinjau tautan: `src/app/opengraph-image.jpg`.

> **Catatan:** proyek ini berada di folder OneDrive. Sinkronisasi OneDrive dapat memperlambat `pnpm install` dan mengunci file di `node_modules`/`.next`. Disarankan memindahkan proyek ke folder di luar OneDrive (mis. `C:\dev\nexora-academic`).
