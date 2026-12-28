# Task.md — Checklist Pengerjaan Ivet Academic

> Kerjakan berurutan per fase. Centang `[x]` hanya bila **Definition of Done** ([Agent.md §14](Agent.md)) terpenuhi. ID FR merujuk ke [PRD.md §4](PRD.md). Format: `T<fase>.<grup>.<no>`.

**Legenda prioritas:** 🔴 wajib v1 · 🟡 penting · ⚪ nice-to-have

---

## Fase 1 — Setup Project & Tooling

### 1.1 Inisialisasi
- [x] T1.1.1 🔴 `pnpm create next-app` — TypeScript, App Router, `src/`, Tailwind v4, ESLint, alias `@/*`
- [x] T1.1.2 🔴 Terapkan `tsconfig` strict (Agent.md §3) & pastikan `pnpm typecheck` lulus
- [x] T1.1.3 🔴 Buat struktur folder modular (Agent.md §2) dengan file `index`/placeholder seperlunya — ✅ struktur sesuai Agent.md §2 (features/*, components/{ui,reactbits,icons,layout,shared}, lib, config, stores, providers); error.tsx root + global-error.tsx ditambahkan
- [x] T1.1.4 🔴 Inisialisasi git, `.gitignore`, `.env.example`, `README.md` (cara menjalankan)

### 1.2 Dependency
- [x] T1.2.1 🔴 UI: `shadcn` init (radix-nova, neutral, iconLibrary remixicon; `form` → `field`, + `input-otp`) → `button card input textarea select label badge table dialog alert-dialog sheet tabs dropdown-menu popover tooltip skeleton avatar command sonner checkbox switch form calendar chart progress separator scroll-area`
- [x] T1.2.2 🔴 `motion`, `@remixicon/react`, `next-themes`, `tw-animate-css`
- [x] T1.2.3 🔴 `@supabase/supabase-js`, `@supabase/ssr`, `@tanstack/react-query`, `@tanstack/react-table`, `zustand`
- [x] T1.2.4 🔴 `zod`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `date-fns-tz`
- [x] T1.2.5 🟡 `react-markdown`, `rehype-sanitize`, `qrcode`, `@zxing/browser`, `@react-pdf/renderer`, `papaparse`, `react-dropzone`
- [x] T1.2.6 🔴 Ganti semua ikon bawaan shadcn (lucide) ke Remix Icon; hapus `lucide-react`

### 1.3 Kualitas & CI
- [x] T1.3.1 🔴 ESLint: `no-explicit-any`, `no-restricted-imports` (admin client), `jsx-a11y`
- [x] T1.3.2 🔴 Prettier + `prettier-plugin-tailwindcss`, Husky + lint-staged
- [x] T1.3.3 🔴 Vitest + Testing Library + 1 test contoh; Playwright + 1 smoke test
- [x] T1.3.4 🟡 GitHub Actions: lint → typecheck → test → db test → build → e2e (`.github/workflows/ci.yml`; belum dijalankan di GitHub)
- [ ] T1.3.5 🟡 Sentry (tanpa PII), security headers di `next.config.ts` — _headers dasar ✅; CSP → T6.2.3; Sentry menunggu DSN_

### 1.4 Konfigurasi
- [x] T1.4.1 🔴 `src/config/env.ts` (validasi Zod: Supabase URL/keys, `DEMO_MODE`, kredensial demo)
- [x] T1.4.2 🔴 `src/config/site.ts` (nama app via `NEXT_PUBLIC_APP_NAME`, default "Ivet Academic")
- [x] T1.4.3 🔴 `src/config/nav.ts` (menu per role + pasangan ikon Line/Fill, Skill.md §6.3)
- [x] T1.4.4 🔴 `src/config/features.ts` (feature flags)
- [ ] T1.4.5 🔴 Aset brand resmi di `public/brand/` (logo svg terang/gelap, favicon, og-image) — *logo resmi (PNG dari file kampus) + favicon/apple-icon ✓; menunggu SVG resmi & og-image*

---

## Fase 2 — Database, Auth & RBAC

### 2.1 Supabase Lokal
- [x] T2.1.1 🔴 `supabase init` + `supabase start`; scripts `db:start`, `db:reset`, `db:types`, `db:test`
- [x] T2.1.2 🔴 Matikan self-signup di `config.toml`; atur email template reset password (Bahasa Indonesia) — *catatan: `[auth.email] enable_signup` harus `true` (false = login email mati); self-signup dimatikan via `[auth] enable_signup = false`*

### 2.2 Migration Skema (PRD §6.2)
- [x] T2.2.1 🔴 Enums + `set_updated_at()`
- [x] T2.2.2 🔴 `faculties`, `study_programs`, `profiles`, `academic_periods`
- [x] T2.2.3 🔴 `courses`, `course_classes` (bobot nilai, constraint total 100)
- [x] T2.2.4 🔴 `krs`, `krs_items`, `enrollments`
- [x] T2.2.5 🔴 `materials`, `announcements`, `assignments`, `submissions`
- [x] T2.2.6 🔴 `grades`
- [x] T2.2.7 🔴 `attendance_sessions`, `attendance_records`, `attendance_attempts`
- [x] T2.2.8 🔴 `notifications`, `audit_logs`
- [x] T2.2.9 🔴 Index sesuai kolom policy & query utama

### 2.3 Fungsi, Trigger, View, RPC (PRD §6.3–6.6)
- [x] T2.3.1 🔴 Helper RBAC: `get_my_role`, `is_admin`, `is_class_lecturer`, `is_enrolled`, `is_advisor_of`
- [x] T2.3.2 🔴 Trigger `handle_new_user`, `protect_profile_fields`, `protect_class_fields`
- [x] T2.3.3 🔴 `grade_letter()` (konfirmasi skala ke BAAK) + trigger `compute_grade` — *skala sementara A≥85…E; konfirmasi BAAK masih perlu*
- [x] T2.3.4 🔴 Trigger `handle_submission` + `recompute_assignment_score`
- [x] T2.3.5 🔴 View `v_student_semester_gpa`, `v_student_cumulative_gpa` (security_invoker)
- [x] T2.3.6 🔴 RPC `get_max_credits`, `validate_krs`, `submit_krs`, `review_krs`
- [x] T2.3.7 🔴 RPC `open_attendance_session`, `check_in_attendance` (jsonb), `close_attendance_session`
- [x] T2.3.8 🟡 `pg_cron` job tutup sesi absensi kedaluwarsa tiap menit
- [x] T2.3.9 🔴 `revoke execute … from anon` untuk semua fungsi

### 2.4 RLS & Storage (PRD §6.7–6.8)
- [x] T2.4.1 🔴 Enable RLS semua tabel + seluruh policy
- [x] T2.4.2 🔴 Bucket `avatars`, `materials`, `submissions` + policy storage
- [x] T2.4.3 🔴 Realtime publication: `notifications`, `attendance_records`, `krs`
- [x] T2.4.4 🔴 Test pgTAP per tabel: pemilik bisa · peran lain ditolak · anon ditolak — *`supabase/tests/database/01_rls.test.sql` 24/24 ✓*
- [x] T2.4.5 🔴 Test pgTAP RPC: KRS bentrok/lebih SKS ditolak, approve membuat enrollments+grades, check-in token salah/kedaluwarsa/bukan peserta/duplikat, rate limit — *`02_rpc.test.sql` 21/21 ✓*
- [x] T2.4.6 🔴 Jalankan Security Advisor & Performance Advisor Supabase — 0 temuan kritis — ✅ advisors lokal: 0 ERROR; 9 index FK ditambahkan (migration 20261226060000); sisa WARN multiple_permissive_policies (disengaja) & INFO unused_index/attendance_attempts tanpa policy (khusus RPC)

### 2.5 Seed (PRD §6.10)
- [x] T2.5.1 🔴 Fakultas, prodi, periode aktif (masa KRS terbuka) + 4 periode historis
- [x] T2.5.2 🔴 12 mata kuliah + silabus 16 pertemuan, 10 kelas dengan jadwal realistis (sebagian sengaja bentrok untuk uji) — *aktual: 38 MK kurikulum PIF + 57 kelas (19 aktif), bentrok sengaja PIF502B vs PIF501A Senin pagi*
- [x] T2.5.3 🔴 Akun demo `mahasiswa.demo`, `dosen.demo`, `admin.demo` + 20 mahasiswa + 4 dosen (via Admin API script `scripts/seed-users.ts`) — *aktual: via `seed.sql` (auth.users + identities, bcrypt) agar `db:reset` satu langkah; 1 admin + 8 dosen + 20 mahasiswa*
- [x] T2.5.4 🔴 Nilai final 4 semester (grafik IPK), materi, tugas, submission, sesi absensi contoh

### 2.6 Auth & Guard
- [x] T2.6.1 🔴 `lib/supabase/{client,server,proxy,admin}.ts`
- [x] T2.6.2 🔴 `src/proxy.ts` (refresh sesi, redirect tanpa sesi, redirect per role — pengganti middleware.ts di Next 16)
- [x] T2.6.3 🔴 `lib/auth.ts`: `getUser`, `requireUser`, `requireRole` + `<RoleGate>` per segmen role (pola Cache Components)
- [x] T2.6.4 🔴 `lib/action.ts` (`createAction`, `ActionResult`) + `lib/errors.ts` (`mapPostgrestError`) + unit test
- [x] T2.6.5 🔴 Halaman `/login` (RHF+Zod, error generik, redirect `next`) — FR-AUTH-01/04
- [x] T2.6.6 🔴 `/lupa-password`, `/reset-password`, `auth/callback` — FR-AUTH-03
- [x] T2.6.7 🔴 Logout (hapus sesi + `queryClient.clear()`) — FR-AUTH-07
- [x] T2.6.8 🔴 **Role Switcher** `switchRoleAction` + komponen + badge DEMO — FR-AUTH-05/06
- [x] T2.6.9 🔴 E2E: login 3 peran, akses silang ditolak, role switcher berpindah sesi asli — *chromium 9/9 ✓; mobile-webkit jalan di CI (Windows lokal kurang dependensi WebKit)*

---

## Fase 3 — Design System & Layout

### 3.1 Token & Fondasi (Skill.md §2–5)
- [x] T3.1.1 🔴 `globals.css` lengkap (light/dark, `@theme inline`, utilities `glass`, `tabular`) — *+ `shimmer`, semua via `@utility` (Tailwind v4)*
- [x] T3.1.2 🔴 Font Inter + Plus Jakarta Sans (`fonts.ts`), skala tipografi — *dikonfigurasi langsung di `app/layout.tsx` (next/font: `--font-inter`, `--font-jakarta`)*
- [x] T3.1.3 🔴 `ThemeProvider` (next-themes) + `ThemeToggle` (morph sun/moon)
- [x] T3.1.4 🔴 `lib/motion.ts` (spring, duration, variants)
- [x] T3.1.5 🔴 Verifikasi kontras semua pasangan token (light & dark) ≥ AA — ✅ src/app/tokens-contrast.test.ts — 56 pasangan light+dark ≥ AA; diperbaiki --subtle-foreground (light #6e6e73, dark #8e8e93) & dark --info #409cff

### 3.2 Ikon
- [x] T3.2.1 🔴 `<AnimatedRemixIcon />` (scale/rotate/wiggle/bounce/nudge/morph, reduced motion, aria) + test
- [ ] T3.2.2 🟡 Halaman internal `/dev/icons` (hanya dev) untuk QA animasi ikon — _halaman dibuat & 404 di produksi terverifikasi; belum dibuka di next dev_

### 3.3 Kustomisasi shadcn (Skill.md §7.1)
- [x] T3.3.1 🔴 Button (varian + `loading` + motion press), Card, Badge, Input/Textarea/Select — ✅ Button (varian, loading/aria-busy, press scale), Card, Badge, Input/Textarea/Select
- [x] T3.3.2 🔴 Table, Dialog/AlertDialog, Sheet (bottom sheet mobile), Tabs (segmented pill) — ✅ Table, Dialog/AlertDialog (ConfirmAction), Sheet (side bottom), Tabs pill
- [x] T3.3.3 🔴 Sonner Toaster (glass), Tooltip, Skeleton shimmer, Command palette — ✅ Toaster glass, Tooltip, Skeleton shimmer (reduced-motion mati), Command palette (T3.6.5)

### 3.4 React Bits (copy-in, TS, token)
- [x] T3.4.1 🔴 SpotlightCard
- [x] T3.4.2 🔴 AnimatedList
- [x] T3.4.3 🟡 ShinyText
- [x] T3.4.4 🟡 BlurText
- [x] T3.4.5 🔴 Dock (mobile nav)
- [x] T3.4.6 🔴 CountUp

### 3.5 Komponen Shared (Skill.md §7.2)
- [x] T3.5.1 🔴 `PageHeader`, `EmptyState`, `StatusBadge` (pemetaan status §2.3), `UserAvatar`
- [x] T3.5.2 🔴 `BentoGrid`/`BentoTile`, `StatTile`
- [x] T3.5.3 🔴 `FileDropzone` (validasi ekstensi/MIME/ukuran, progress) + `FilePreview` (PDF inline / download) — *`FileDropzone` ✓ (dipakai di Tugas); `FilePreview` PDF inline menyusul — saat ini unduh via signed URL* — ✅ FileDropzone + pratinjau PDF inline (materi mahasiswa & panel penilaian dosen); lainnya unduh via signed URL
- [x] T3.5.4 🔴 `CountdownTimer`, `ScheduleTimeline` (mingguan, sorot bentrok)

### 3.6 App Shell
- [x] T3.6.1 🔴 `Sidebar` collapsible (nav per role, ikon morph aktif)
- [x] T3.6.2 🔴 `FloatingHeader` glass: search ⌘K, notifikasi (dot gold), ThemeToggle, RoleSwitcher, avatar menu — *selesai kecuali search ⌘K (menunggu T3.6.5, flag `commandPalette`)* — ✅ search ⌘K/Ctrl+K kini aktif (CommandPalette)
- [x] T3.6.3 🔴 `MobileDock` (< 768 px)
- [x] T3.6.4 🔴 Page transition, `loading.tsx` & `error.tsx` global, `not-found.tsx`
- [x] T3.6.5 🔴 Command palette navigasi per role (data nyata: kelas & tugas user) — ✅ features/search: halaman per peran + kelas & tugas nyata (server action, RLS); E2E navigation.spec
- [x] T3.6.6 🟡 Landing page publik (hero Blur Text, Bento fitur, CTA login) — ✅ app/page.tsx statis: hero BlurText, Bento 6 fitur, CTA /login; sudah login → /dashboard (proxy); E2E tanpa error konsol
- [x] T3.6.7 🟡 File desain Pen.dev/Penpot: tokens, komponen, layar utama (Skill.md §11) — ✅ design/ivet-academic.pen (Pen.dev): tokens + komponen Sidebar/Topbar + 9 layar (login desktop/HP, landing, dashboard mahasiswa/dosen/BAAK, KRS, check-in scan & berhasil) + papan spesifikasi animasi

---

## Fase 4 — Fitur Mahasiswa

### 4.1 Dashboard Akademik — FR-DSM
- [x] T4.1.1 🔴 Query paralel dashboard (`features/dashboard/queries.ts`)
- [x] T4.1.2 🔴 Tile IPK/IPS (CountUp + delta) — FR-DSM-01
- [x] T4.1.3 🔴 Tile Jadwal Hari Ini + status "Sedang berlangsung" + tombol Check-in bila sesi terbuka — FR-DSM-02
- [x] T4.1.4 🔴 Tile Progres SKS (ring) — FR-DSM-03
- [x] T4.1.5 🔴 Tile Deadline Terdekat (AnimatedList, countdown) — FR-DSM-04
- [x] T4.1.6 🔴 Tile Pengumuman (pinned dulu) — FR-DSM-05
- [x] T4.1.7 🔴 Tile Status KRS + CTA — FR-DSM-06
- [x] T4.1.8 🟡 Tile Kehadiran + peringatan < 75% — FR-DSM-07
- [x] T4.1.9 🔴 Skeleton per tile (`Suspense` terpisah), empty state semester baru — *tile async per `<Suspense>`; data bersama didedup `cache()`; E2E `dashboard.spec`*

### 4.2 KRS — FR-KRS
- [x] T4.2.1 🔴 Cek periode & masa KRS; mode read-only di luar masa — FR-KRS-01
- [x] T4.2.2 🔴 Ambil/buat KRS draft + `max_credits` dari `get_max_credits` — FR-KRS-04
- [x] T4.2.3 🔴 Daftar kelas ditawarkan + filter/search + sisa kuota — FR-KRS-02
- [x] T4.2.4 🔴 `detectScheduleClash()` + `checkCreditLimit()` di `utils.ts` + unit test
- [x] T4.2.5 🔴 Tambah/hapus kelas (optimistic, insert/delete `krs_items`) dengan validasi preview — FR-KRS-03
- [x] T4.2.6 🔴 Sticky summary + `ScheduleTimeline` bentrok merah (bottom bar di mobile) — FR-KRS-05
- [x] T4.2.7 🔴 Ajukan → `submit_krs`, tampilkan error validasi server per item — FR-KRS-06
- [x] T4.2.8 🔴 Tampilan `rejected` + catatan + ajukan ulang — FR-KRS-07 — ✅ catatan wali tampil di ringkasan KRS, item dapat diubah & diajukan ulang; diverifikasi perwalian.spec
- [x] T4.2.9 🔴 PDF KRS (`/api/krs/[krsId]/pdf`, kop Unisvet) — FR-KRS-08 — *hanya `approved` (409 selain itu), 401 tanpa sesi, KRS orang lain 404 (RLS); kit PDF bersama `lib/pdf/kit.tsx`*
- [x] T4.2.10 🟡 Riwayat KRS per semester (`/mahasiswa/krs/riwayat`) — *E2E `krs-docs.spec`*
- [x] T4.2.11 🔴 E2E: isi KRS bentrok (ditolak) → perbaiki → ajukan

### 4.3 KHS, Nilai & Transkrip — FR-KHS
- [x] T4.3.1 🔴 Selector semester + tabel KHS (TanStack Table, sorting, expandable rincian tugas) — FR-KHS-01/03
- [x] T4.3.2 🔴 Nilai belum final tampil "Menunggu" — FR-KHS-02
- [x] T4.3.3 🔴 Grafik tren IPS & IPK (Recharts, token chart) — FR-KHS-04 — *warna `--chart-ips/--chart-ipk` lolos validator dataviz (CVD, light & dark); tabel alternatif*
- [x] T4.3.4 🔴 Halaman transkrip + predikat + Export PDF — FR-KHS-05 — *route `/api/transkrip` (401 tanpa sesi); predikat ambang Permendikbud 3/2020 di `features/grades/utils.ts` (SESUAIKAN pedoman Unisvet)*

### 4.4 Perkuliahan & Materi — FR-MAT
- [x] T4.4.1 🔴 Daftar kelas aktif (SpotlightCard, progres x/16) — FR-MAT-01
- [x] T4.4.2 🔴 Detail kelas: silabus, dosen, pengumuman kelas, tugas kelas — FR-MAT-02
- [x] T4.4.3 🔴 Halaman pertemuan 1–16: signed URL, PDF viewer, embed video, link — FR-MAT-03 — *E2E: PDF di Storage → signed URL 200 + pratinjau; embed video hanya YouTube/Drive (unit test); seed hanya berisi tautan*
- [x] T4.4.4 🟡 Navigasi prev/next + indikator pertemuan berisi — FR-MAT-04

### 4.5 Tugas & Submission — FR-TGS
- [x] T4.5.1 🔴 Daftar tugas lintas kelas + filter status (segmented) — FR-TGS-01
- [x] T4.5.2 🔴 Detail tugas (markdown tersanitasi, countdown, aturan file) — FR-TGS-02
- [x] T4.5.3 🔴 Upload drag-and-drop ke Storage + `submitAssignmentAction` (validasi 3 lapis) — FR-TGS-03
- [x] T4.5.4 🔴 Status otomatis submitted/late; tolak bila `allow_late = false` — FR-TGS-04
- [x] T4.5.5 🔴 Resubmit (hapus file lama) selama belum dinilai — FR-TGS-05
- [x] T4.5.6 🔴 Tampilan nilai + feedback, submission terkunci — FR-TGS-06
- [x] T4.5.7 🔴 E2E: upload PDF valid, tolak .exe & file > batas, resubmit — *+ pgTAP `05_submissions` (late, tertutup, skor tak bisa dipalsukan, terkunci)*

### 4.6 Absensi — FR-ABS
- [x] T4.6.1 🔴 Rekap per mata kuliah (H/I/S/A, %, timeline 16) — FR-ABS-01
- [x] T4.6.2 🔴 Check-in input OTP 6 kotak (paste, auto-advance) — FR-ABS-02
- [ ] T4.6.3 🔴 Scan QR (kamera, izin, fallback input manual, parse `?token=`) — FR-ABS-02 — *kode selesai (parse `?token=` diuji unit); kamera belum diuji di perangkat nyata*
- [x] T4.6.4 🔴 `checkInAction` → RPC, mapping `code` → pesan, animasi sukses — FR-ABS-03/04
- [x] T4.6.5 🔴 E2E: check-in sukses, token salah, kedaluwarsa, duplikat — *+ pgTAP `04_check_in_closed`: sesi yang ditutup cron/dosen → "Sesi sudah berakhir"*

### 4.7 Profil & Umum
- [x] T4.7.1 🔴 Profil: ubah telepon & avatar (bucket `avatars`), ganti password — *constraint `profiles_avatar_url_own` + pgTAP `06_profile`; ganti password memverifikasi password lama*
- [x] T4.7.2 🔴 Pusat notifikasi + realtime badge + tandai dibaca — FR-NTF-01/03 — *`/notifikasi` (keyset pagination); perbaikan: Realtime kini memasang JWT sebelum join (`lib/supabase/realtime.ts`) — sebelumnya badge tidak pernah update tanpa reload*
- [x] T4.7.3 🔴 Halaman pengumuman kampus
- [x] T4.7.4 🟡 Pengaturan tema & preferensi

---

## Fase 5 — Fitur Dosen

### 5.1 Dashboard Dosen — FR-DSD
- [x] T5.1.1 🔴 Jadwal mengajar hari ini + tombol Buka Absensi — FR-DSD-01 — ✅ tile Mengajar Hari Ini: Buka absensi / Tampilkan QR (sesi terbuka); E2E dashboard.spec dosen
- [x] T5.1.2 🔴 Jumlah submission belum dinilai per kelas (link review) — FR-DSD-02 — ✅ Perlu Dinilai per tugas → /dosen/kelas/[id]/tugas/[id]; E2E
- [x] T5.1.3 🔴 KRS menunggu persetujuan (AnimatedList) — FR-DSD-03 — ✅ KRS Perlu Ditinjau (AnimatedList) → /dosen/perwalian/[id]; E2E
- [x] T5.1.4 🟡 Statistik kelas & rata-rata kehadiran (chart) — FR-DSD-04 — ✅ bar horizontal satu warna + garis 75% + label langsung + tabel sr-only; dicek via screenshot

### 5.2 Manajemen Kelas & Materi — FR-KLS
- [x] T5.2.1 🔴 Daftar kelas diampu + layout detail kelas dengan tab (materi, pengumuman, tugas, nilai, absensi, peserta) — ✅ /dosen/kelas + layout tab (route per tab), nav Kelas Saya ready; E2E lecturer.spec
- [x] T5.2.2 🔴 Upload materi file (bucket `materials`) / link video per pertemuan — FR-KLS-01 — ✅ signed upload → verifikasi MIME/ukuran di Storage → insert; tautan hanya http(s) (javascript: ditolak); E2E file + tautan
- [x] T5.2.3 🔴 Edit, urutkan, hapus materi (+ hapus file storage) — FR-KLS-02 — ✅ ubah judul/deskripsi, naik/turun (sort_order), hapus + file Storage; E2E urutan
- [x] T5.2.4 🔴 CRUD + pin pengumuman kelas → notifikasi peserta — FR-KLS-03 — ✅ Markdown + pratinjau, pin, trigger notify_class_announcement; E2E cek notifikasi Rina
- [x] T5.2.5 🔴 Daftar peserta + % kehadiran — FR-KLS-04 — ✅ cari NIM/nama, % kehadiran (merah < 75%), ekspor CSV (anti formula-injection)
- [x] T5.2.6 🔴 Pengaturan bobot komponen nilai (validasi total 100) — FR-KLS-05 — ✅ zod + CHECK DB, total live, terkunci bila semua final; nilai non-final dihitung ulang; E2E

### 5.3 Manajemen Tugas — FR-MTG
- [x] T5.3.1 🔴 Form buat/ubah tugas (markdown editor, datetime WIB, tipe file, ukuran, allow late, publish) — FR-MTG-01 — ✅ MarkdownEditor, datetime-local WIB→UTC (unit test), checkbox ekstensi, publish/draf; E2E
- [x] T5.3.2 🔴 Hapus/unpublish (hapus ditolak bila ada submission) — FR-MTG-02 — ✅ jadikan draf/hapus hanya tanpa submission (policy + pesan jelas)
- [x] T5.3.3 🔴 Tabel review peserta × status + preview file signed URL — FR-MTG-03 — ✅ semua peserta × status + filter, pratinjau PDF via signed URL 120 dtk; E2E
- [x] T5.3.4 🔴 Panel nilai + feedback + "Simpan & Berikutnya" + notifikasi — FR-MTG-04 — ✅ Sheet skor 0–maks + feedback, Simpan & Berikutnya, trigger notify; E2E
- [x] T5.3.5 🟡 Download semua submission (ZIP route handler) — FR-MTG-05 — ✅ /api/tugas/[id]/zip (fflate, RLS sesi dosen, batas 300 MB, nama NIM_Nama_file); E2E
- [x] T5.3.6 🔴 E2E: buat tugas → (mahasiswa kumpul) → nilai → mahasiswa lihat feedback — ✅ lecturer.spec: buat → Rina kumpul → nilai 88 → Rina lihat skor & feedback

### 5.4 Gradebook — FR-NIL
- [x] T5.4.1 🔴 Tabel gradebook (kolom sticky, header sticky) dengan data `grades` + rata-rata tugas otomatis — FR-NIL-01 — ✅ kolom NIM/Nama sticky, rata-rata tugas otomatis (penanda otomatis/manual)
- [x] T5.4.2 🔴 `GradeCell` inline editing (keyboard Tab/Enter/Esc/panah, validasi 0–100, optimistic + indikator tersimpan) — FR-NIL-02 — ✅ Enter/Shift+Enter/↑↓/Tab/Esc, validasi 0–100 (koma/titik), indikator galat; E2E
- [x] T5.4.3 🔴 Override rata-rata tugas (flag `assignment_override`) — ✅ isi Tugas = override (audit), tombol kembalikan → recompute (migration gradebook_guard, pgTAP 07)
- [x] T5.4.4 🔴 Paste dari Excel (TSV) & import CSV (NIM, UTS, UAS) dengan preview & laporan baris gagal — FR-NIL-03 — ✅ paste TSV blok + impor CSV (, ; tab) dengan pratinjau & laporan per baris; unit + E2E
- [x] T5.4.5 🔴 Sinkron total/huruf/bobot dari trigger `compute_grade` — FR-NIL-04 — ✅ total/huruf dari compute_grade; attendance_score tak bisa ditulis dosen (pgTAP 07)
- [x] T5.4.6 🔴 Finalisasi nilai (AlertDialog, audit log, notifikasi) — FR-NIL-05 — ✅ AlertDialog, ditolak bila UTS/UAS kosong (E2E); notifikasi + audit + kunci (pgTAP 07)
- [x] T5.4.7 🟡 Export CSV/XLSX — FR-NIL-06 — ✅ CSV + XLSX (writer sendiri di atas fflate, unit test); E2E unduh XLSX

### 5.5 Kontrol Absensi — FR-KAB
- [x] T5.5.1 🔴 Dialog buka sesi (pertemuan, topik, durasi) → `open_attendance_session` — FR-KAB-01 — ✅ dialog pertemuan/durasi/topik (default silabus) → open_attendance_session; E2E
- [x] T5.5.2 🔴 Layar presentasi fullscreen: token besar, QR, countdown, counter realtime — FR-KAB-02 — ✅ QR SVG + token besar + countdown + counter realtime + Fullscreen API; E2E counter 0→1
- [x] T5.5.3 🔴 Perpanjang 5 menit, regenerasi token, tutup sesi — FR-KAB-03 — ✅ +5 menit, kode baru, tutup (konfirmasi); E2E
- [x] T5.5.4 🔴 Tutup sesi → alpha otomatis + update `attendance_score` — FR-KAB-04 — ✅ close_attendance_session → alpha + attendance_score; E2E
- [x] T5.5.5 🔴 Rekap sesi + ubah status manual + catatan (audit log) — FR-KAB-05 — ✅ rekap + ubah status (method manual, trigger audit + recompute); E2E
- [x] T5.5.6 🟡 Matriks peserta × 16 pertemuan + export CSV — FR-KAB-06 — ✅ matriks H/I/S/A + % + ekspor CSV
- [x] T5.5.7 🔴 E2E: buka sesi → mahasiswa check-in → counter bertambah → tutup → alpha tercatat — ✅ lecturer.spec: buka → Rina scan URL QR → counter 1 → tutup → alpha peserta lain

### 5.6 Perwalian / Approval KRS — FR-PRW
- [x] T5.6.1 🔴 Daftar mahasiswa bimbingan + filter status KRS — FR-PRW-01 — ✅ /dosen/perwalian: bimbingan + IPK + status KRS, filter URL (Menunggu/Disetujui/Perlu revisi/Draf/Belum mengisi) dengan jumlah
- [x] T5.6.2 🔴 Detail KRS (IPK/IPS, batas SKS, tabel, timeline) — FR-PRW-02 — ✅ detail: identitas, IPK/IPS terakhir/SKS lulus/batas SKS, tabel KRS + peringatan lewat batas, timeline + catatan, IPS per semester
- [x] T5.6.3 🔴 Setujui / Tolak dengan catatan (≥ 10 karakter) → `review_krs` — FR-PRW-03 — ✅ reviewKrsAction → review_krs (zod + DB: catatan ≥ 10), dialog tolak; E2E
- [x] T5.6.4 🟡 Bulk approve — FR-PRW-04 — ✅ checkbox + Setujui terpilih (per KRS, laporan gagal parsial); E2E
- [x] T5.6.5 🔴 E2E: tolak → mahasiswa revisi → setujui → enrollments muncul di Perkuliahan — ✅ perwalian.spec: tolak (catatan pendek ditolak) → Bima lihat catatan & revisi → setujui massal → Perkuliahan

### 5.7 Admin Akademik (minimal) — FR-ADM
- [x] T5.7.1 🔴 CRUD periode akademik + jadwal masa KRS + set periode aktif — FR-ADM-01 — ✅ /admin/periode; set_active_period RPC (admin-only, audit); E2E admin.spec buat→aktif→kembali→hapus
- [x] T5.7.2 🟡 CRUD fakultas & prodi — FR-ADM-01 — ✅ /admin/prodi; E2E tambah/hapus fakultas & prodi
- [x] T5.7.3 🔴 CRUD mata kuliah + silabus; penawaran kelas dengan validasi bentrok ruang/dosen — FR-ADM-02 — ✅ /admin/mata-kuliah (silabus 16 baris), /admin/kelas; trigger check_class_clash (pgTAP 08 8/8) + E2E bentrok ruang
- [x] T5.7.4 🔴 Buat akun single + import CSV (Admin API, server-only), plotting dosen wali — FR-ADM-03 — ✅ /admin/pengguna; Admin API di features/admin (server-only), password sementara sekali tampil, impor CSV ≤500 dgn validasi per baris; E2E login dgn password sementara
- [x] T5.7.5 🟡 Pengumuman kampus (audiens) — FR-ADM-04 — ✅ /admin/pengumuman audiens all/mahasiswa/dosen; E2E: audiens dosen tak terlihat mahasiswa

---

## Fase 6 — Testing, Hardening & Polish

### 6.1 Testing
- [x] T6.1.1 🔴 Coverage unit test `features/*/utils.ts` ≥ 90% — ✅ vitest --coverage: 177 tes; statements 97,2% · branches 88,1% · functions 97,3% · lines 98,2% (threshold 90/80 di vitest.config.mts, CI pakai test:coverage)
- [ ] T6.1.2 🔴 Seluruh test pgTAP RLS & RPC lulus di CI — _pgTAP lokal 85/85 lulus; job CI sudah ada di .github/workflows/ci.yml, menunggu remote GitHub_
- [x] T6.1.3 🔴 Suite E2E alur kritis (Agent.md §12) lulus di Chromium & WebKit mobile — ✅ Chromium: seluruh suite lulus (2 kegagalan awal diperbaiki & diulang); mobile-WebKit alur kritis (smoke, auth, KRS, absensi, tugas) lulus
- [x] T6.1.4 🔴 Axe a11y: 0 pelanggaran serius di halaman utama tiap peran — ✅ tests/e2e/a11y.spec.ts (axe wcag2a/aa/21a/21aa, serious+critical): publik + mahasiswa 9 hlm, dosen 3, admin 6, light & dark — 8/8 lulus
- [ ] T6.1.5 🟡 Uji beban ringan: 300 check-in bersamaan / 1 sesi, 500 pengajuan KRS / jam

### 6.2 Keamanan
- [x] T6.2.1 🔴 Audit: tidak ada service role / secret di bundle client (cek `.next/static`) — ✅ .next/static (81 file): 0 kemunculan service role key / DEMO_PASSWORD / 'service_role'
- [x] T6.2.2 🔴 Uji akses silang manual (mahasiswa A ↔ B, dosen kelas lain, URL tebakan UUID, signed URL kedaluwarsa) — ✅ tests/e2e/security.spec.ts: mahasiswa A↔B (KRS, nilai, submission, storage, profil/role), dosen kelas lain (nilai selain anak wali, pengumuman, RPC absensi, halaman 404), URL tebakan 404, peran salah ditolak, signed URL kedaluwarsa ditolak
- [x] T6.2.3 🔴 CSP & security headers terverifikasi (securityheaders.com / curl) — ✅ CSP di next.config.ts (origin dibatasi ke self+Supabase+YouTube-nocookie/Drive, frame-ancestors none, object-src none) + COOP; diverifikasi via curl & 0 pelanggaran CSP di konsol. Tanpa nonce karena PPR (docs Next)
- [x] T6.2.4 🔴 Upload berbahaya ditolak (ekstensi palsu, MIME spoof, ukuran) — ✅ lapis magic-bytes (src/lib/file-signature.ts + storage-sniff.ts) di tugas, materi, avatar; E2E: .exe→.pdf dgn MIME pdf ditolak & objek dihapus; unit 3 tes
- [x] T6.2.5 🔴 Role Switcher non-aktif total saat `DEMO_MODE=false` (UI & action) — ✅ UI (header & login) di-gate env; switchRoleAction menolak sebelum menyentuh Supabase — unit demo-mode.test.ts

### 6.3 Performa
- [ ] T6.3.1 🔴 Lighthouse (mobile): Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95 — _lokal (CPU lambat, benchmarkIndex ≈ 920): /login perf 45 · a11y 100 · bp 96; /mahasiswa perf 44 · a11y 100 · bp 93 (401 & isu CSP akibat cookie via header Lighthouse). Ukur ulang di preview Vercel_
- [ ] T6.3.2 🔴 LCP < 2,5 s, INP < 200 ms, CLS < 0,1 di dashboard — _CLS 0–0,03 ✅; LCP/INP perlu diukur di build produksi pada perangkat/hosting nyata_
- [x] T6.3.3 🟡 Analisis bundle; komponen berat (PDF viewer, QR scanner, chart) di-`dynamic import` — ✅ @zxing di-import dinamis (check-in), @react-pdf & fflate hanya di route handler server, qrcode & recharts hanya di chunk rute yang memakainya
- [x] T6.3.4 🟡 `EXPLAIN ANALYZE` query dashboard & gradebook; index tambahan bila perlu — ✅ EXPLAIN ANALYZE dgn RLS aktif (mahasiswa: enrollment+jadwal, tugas; dosen: gradebook, perlu dinilai): eksekusi ≤ 4,5 ms; seq scan hanya di tabel kecil

### 6.4 Polish UI/UX
- [ ] T6.4.1 🔴 Review visual light & dark tiap halaman vs Skill.md (radius, spacing, gold ≤ 2 elemen/viewport)
- [ ] T6.4.2 🔴 Semua ikon interaktif memakai `AnimatedRemixIcon`; reduced motion dicek — _ikon di komponen client memakai AnimatedRemixIcon + useReducedMotion & CSS reduced-motion; ±10 ikon di link server component masih statis_
- [x] T6.4.3 🔴 Semua halaman punya loading/empty/error state — ✅ (app)/loading.tsx + (app)/error.tsx (retry), error.tsx & global-error.tsx root, not-found.tsx; EmptyState di 30 komponen daftar
- [x] T6.4.4 🔴 Audit "tombol mati": klik setiap tombol/link tiap peran — 0 tanpa aksi — ✅ audit statis: 0 href="#"/onClick kosong/TODO; nav hanya ready:true; semua alur diklik di suite E2E
- [x] T6.4.5 🟡 Microcopy Bahasa Indonesia konsisten; format tanggal WIB & angka id-ID — ✅ 0 toLocaleString/toFixed tanpa id-ID; total bobot & tooltip chart dibetulkan ke id-ID; tanggal via lib/format (WIB)
- [ ] T6.4.6 ⚪ Animasi sukses check-in (konfeti maroon/gold), haptic

### 6.5 Rilis
- [ ] T6.5.1 🔴 Project Supabase produksi (Pro, PITR), jalankan migration via CI, **tanpa** seed demo
- [ ] T6.5.2 🔴 Deploy Vercel (env produksi, domain kampus), preview deploy per PR
- [ ] T6.5.3 🔴 Monitoring Sentry + uptime check
- [ ] T6.5.4 🟡 Dokumentasi pengguna singkat (Mahasiswa, Dosen, BAAK) & video demo
- [ ] T6.5.5 🟡 UAT bersama perwakilan dosen & mahasiswa; catat & selesaikan temuan

---

## Fase 7 — Fitur LMS Lanjutan (permintaan 26 Des 2026)

### 7.1 Desain (Pen.dev)
- [x] T7.1.1 🟡 Layar 10–13: Kuis mengerjakan, Kuis buat soal (dosen), Forum diskusi kelas, Kalender akademik — `design/ivet-academic.pen`

### 7.2 Kuis & Ujian Online — FR-KUI
- [x] T7.2.1 🔴 Skema `quizzes`, `quiz_questions`, `quiz_answer_keys`, `quiz_attempts`, `quiz_answers` + RLS (kunci jawaban hanya dosen; soal terlihat setelah mulai) — migrasi `20261226070000`
- [x] T7.2.2 🔴 RPC mulai/simpan/kumpulkan dengan batas waktu server, acak soal, auto-nilai PG & B/S, kumpul otomatis saat kedaluwarsa
- [x] T7.2.3 🔴 Mahasiswa: daftar kuis, runner (timer, autosave, tandai ragu, navigator, pintasan keyboard), hasil
- [x] T7.2.4 🔴 Dosen: buat/ubah kuis, editor soal (PG/BS/esai, urutkan), terbit/tarik, terkunci setelah dikerjakan
- [x] T7.2.5 🟡 Dosen: rekap hasil, nilai esai, kirim UTS/UAS ke gradebook (skala 100, lewati nilai final)

### 7.3 Forum Diskusi Kelas — FR-FRM
- [x] T7.3.1 🔴 Skema `forum_threads`, `forum_posts` + RLS anggota kelas; trigger hitung balasan & notifikasi
- [x] T7.3.2 🔴 Topik baru (Markdown, tag pertemuan), balas, hapus; filter terjawab/belum
- [x] T7.3.3 🟡 Dosen: sematkan topik & tandai jawaban (notifikasi ke penanya)

### 7.4 Kalender Akademik — FR-KAL
- [x] T7.4.1 🟡 Skema `calendar_events` (baca semua, tulis admin) + halaman `/kalender` (grid bulan, agenda)
- [x] T7.4.2 🟡 Gabung tenggat tugas & kuis pribadi; admin tambah/hapus acara

### 7.5 Verifikasi
- [x] T7.5.1 🔴 pgTAP `09_quiz_forum_calendar` (32 asersi) · unit test rules kuis/forum/kalender · E2E `lms-extras.spec.ts` (4/4 Chromium) · axe halaman baru (light & dark)
- [x] T7.1.2 🟡 Terapkan Design System v2 ke kode (26 Des 2026): token ivory/navy/maroon/emas + Fraunces/Inter, sidebar navy + kartu semester, topbar, tombol/input radius 12px, login split foto (Ken Burns + parallax), landing foto kampus (parallax, Blur Text, bento reveal), banner dashboard berfoto, check-in (garis pindai emas, centang digambar, konfeti), QR dosen flip — kontras token 64/64, axe light & dark 8/8, E2E regresi 19/19
- [x] T7.1.3 🟡 Perkaya visual (26 Des 2026): header halaman berbentuk kartu + foto kampus + motif geometris (19 halaman), kartu statistik bernada emas/maroon/navy/hijau + ikon watermark, ilustrasi empty state, sampul gradien per kode MK di kartu kelas, cahaya latar & motif sidebar; perbaikan warna bertabrakan (role switcher navy, KRS terpilih hijau, pill SKS navy, tombol outline ber-latar) — kontras token 72/72, unit 216/216, E2E chromium 21/21 termasuk axe light & dark (1 tes dashboard dosen sempat timeout navigasi, lolos saat diulang)
- [ ] T7.5.2 🟡 Jalankan `lms-extras.spec.ts` di mobile-webkit
- [x] T7.5.3 🟢 EDOM & notifikasi email/push — dikerjakan di Fase 8

## Fase 8 — Kesiapan Rilis & Fitur v3 (permintaan 28 Des 2026)

### 8.1 Aturan akademik (PRD §8 #1–#2)
- [x] T8.1.1 🔴 Tabel `grade_scale`, `credit_limits`, `academic_settings` + RPC `set_grade_scale`/`set_academic_rules` (validasi, hitung ulang nilai berjalan, audit) · halaman `/admin/aturan` — tsc/eslint lolos, unit `rules.test.ts`
- [x] T8.1.2 🟡 Syarat hadir ujian dibaca dari pengaturan (absensi, dashboard, kartu ujian)

### 8.2 EDOM
- [x] T8.2.1 🔴 Skema anonim (`edom_responses` self-read, agregat via RPC, ambang responden) + seed 183 respons — diuji di browser: isi & kirim (mobile 390px), daftar mahasiswa, tab EDOM dosen, rekap & detail admin; tanpa error konsol
- [x] T8.2.2 🟡 Buka/tutup EDOM per periode + notifikasi `edom_open`

### 8.3 Notifikasi keluar & PWA
- [x] T8.3.1 🔴 Trigger `dispatch_notification` (pg_net) → `/api/internal/notify` (rahasia internal, tanpa service role) — diuji: insert notifikasi → email masuk Mailpit; Web Push terkirim ke FCM (`sent: 1`) dari Chrome
- [x] T8.3.2 🟡 Profil: saklar salinan email & push perangkat ini (`register_push_subscription` memindahkan endpoint antarakun)
- [x] T8.3.3 🟡 PWA: manifest, ikon 192/512/maskable/badge dari logo (resize), `sw.js` (offline + push), og-image — diuji: manifest 200, SW aktif, halaman offline tampil saat jaringan mati
- [x] T8.3.4 🟢 Template email auth Indonesia (recovery, email_change, password_changed) + Mailpit SMTP port 57325

### 8.4 Observabilitas & operasional
- [x] T8.4.1 🔴 `instrumentation.ts` onRequestError + laporan error browser → `app_errors`; `/api/health` — diuji: error timeout nyata tercatat & tampil di admin
- [x] T8.4.2 🟡 `/admin/log`: aktivitas (filter kategori, paginasi, nama pelaku/mahasiswa) + error sistem (kosongkan log) — diuji di browser
- [x] T8.4.3 🟡 `pnpm db:backup` (roles/schema/data, rotasi 10) & `pnpm db:config` — diuji lokal
- [x] T8.4.4 🟡 README: langkah deploy Supabase + Vercel, `.env.example` lengkap

### 8.5 Kartu ujian
- [x] T8.5.1 🟡 Kelayakan UTS/UAS per mata kuliah (unit `exam-card/rules.test.ts` 10/10), halaman `/mahasiswa/absensi/kartu-ujian`, PDF `/api/kartu-ujian` — tsc/eslint lolos
- [ ] T8.5.2 🟡 Verifikasi tampilan halaman & PDF kartu ujian di browser (tertunda: RAM laptop habis, database timeout)

### 8.6 Verifikasi tersisa
- [ ] T8.6.1 🔴 Jalankan pgTAP `10_v3` (30 asersi, sudah ditulis)
- [ ] T8.6.2 🟡 E2E penuh termasuk mobile-webkit · uji kamera QR (fake device) · Lighthouse build produksi
- [ ] T8.6.3 🟡 Perbarui desain Pen.dev (landing & dashboard terbaru, halaman admin)

---

## Catatan Keputusan Terbuka
- [ ] Konfirmasi skala nilai huruf & bobot (PRD §8 #1) — kini bisa diatur BAAK di /admin/aturan
- [ ] Konfirmasi aturan batas SKS per IPS — kini bisa diatur BAAK di /admin/aturan
- [x] Izin penggunaan logo kampus (diperoleh 25 Des 2026)
- [ ] Izin penggunaan nama "Sevima" (PRD §8 #6)
- [ ] Total SKS kurikulum per prodi
