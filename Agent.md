# Agent.md — Aturan Arsitektur & Panduan AI Coding
**Ivet Academic (Sevima Unisvet) · Next.js App Router + Supabase**

> Wajib dibaca oleh setiap developer **dan AI coding agent** sebelum menulis/ubah kode. Jika ada konflik: **PRD.md** (apa yang dibangun) > **Agent.md** (bagaimana membangunnya) > **Skill.md** (bagaimana tampilannya). Progres dicatat di **Task.md**.

---

## 0. Aturan Emas (Non-Negotiable)

1. **End-to-end atau tidak sama sekali.** Setiap tombol, link, form, dan menu harus terhubung ke aksi nyata: UI → Server Action / Route Handler / RPC → Supabase (dengan RLS) → UI terbarui (revalidate/optimistic). **Dilarang** ada tombol `onClick={() => {}}`, `href="#"`, `console.log("TODO")`, atau toast "Coming soon".
2. **Tidak ada data dummy di UI.** Tidak boleh array hardcoded untuk jadwal, nilai, tugas, dsb. Data demo masuk lewat `supabase/seed.sql` sehingga alurnya nyata. Satu-satunya konstanta yang boleh: konfigurasi (enum label, peta ikon, opsi durasi).
3. **Fitur belum siap = tidak dirender.** Sembunyikan di balik feature flag (`src/config/features.ts`) — jangan tampilkan tombol mati.
4. **Keamanan berlapis.** Middleware (redirect) + guard di layout server + validasi Zod di server + **RLS di database**. RLS adalah garis pertahanan terakhir dan wajib ada untuk *setiap* tabel.
5. **TypeScript strict, nol `any`.** Tipe database di-generate dari Supabase, bukan ditulis tangan.
6. **Ikuti Skill.md.** Hanya token desain, hanya Remix Icon via `<AnimatedRemixIcon />` untuk ikon interaktif, hanya preset motion dari `src/lib/motion.ts`.
7. **Selesai = lulus Definition of Done (§14)** dan checkbox Task.md diperbarui.

---

## 1. Tech Stack & Versi

| Lapisan | Teknologi | Catatan |
|---|---|---|
| Framework | Next.js **16.5** (App Router, `cacheComponents`, `partialPrefetching`), React 19.3, TypeScript 5.9 | Server Components default; Turbopack; Tailwind via `@tailwindcss/turbopack` (tanpa PostCSS). Next 16 berbeda dari data pelatihan AI — baca `node_modules/next/dist/docs/` (lihat `AGENTS.md`) |
| Styling | Tailwind CSS v4 (CSS-first `@theme`), `tw-animate-css` | Token di `globals.css` (Skill.md §2.4) |
| UI | shadcn/ui (style "new-york", base color neutral) dikustom | Ikon shadcn diganti Remix Icon |
| Animasi | `motion` (Framer Motion) — `motion/react` | Preset di `src/lib/motion.ts` |
| Ikon | `@remixicon/react` | Via `<AnimatedRemixIcon />` |
| Backend | Supabase: Postgres, Auth, RLS, Storage, Realtime, pg_cron | `@supabase/ssr`, `@supabase/supabase-js` |
| Server state | TanStack Query v5 | Untuk interaksi client intensif (gradebook, KRS, notifikasi) |
| Client state | Zustand | Hanya UI state (sidebar, KRS cart preview, command palette) |
| Form & validasi | React Hook Form + Zod (+ `@hookform/resolvers`) | Skema Zod dipakai bersama client & server |
| Tabel | TanStack Table v8 | Gradebook, rekap absensi, daftar KRS |
| Chart | Recharts (via shadcn Chart) | Tren IPK, kehadiran |
| PDF | `@react-pdf/renderer` (server, route handler) | KRS, transkrip |
| QR | `qrcode` (generate), `@zxing/browser` (scan) | Absensi |
| Tanggal | `date-fns` + `date-fns-tz` (`Asia/Jakarta`), locale `id` | |
| Toast | `sonner` | |
| Tema | `next-themes` (class strategy) | |
| Test | Vitest + Testing Library, Playwright, pgTAP (Supabase) | |
| Kualitas | ESLint (next/core-web-vitals + typescript strict), Prettier + `prettier-plugin-tailwindcss`, Husky + lint-staged | |
| Package manager | **pnpm** | Lockfile wajib di-commit |

---

## 2. Struktur Folder (Modular, Feature-based)

```
.
├── PRD.md · Skill.md · Agent.md · Task.md
├── supabase/
│   ├── config.toml
│   ├── migrations/                 # SQL berurutan, timestamped, TIDAK pernah diedit setelah merge
│   ├── seed.sql                    # data demo nyata
│   └── tests/                      # pgTAP: rls_*.test.sql
├── public/brand/                   # logo resmi Unisvet (svg), favicon, og-image
├── src/
│   ├── app/
│   │   ├── (public)/               # landing, tanpa auth
│   │   │   └── page.tsx
│   │   ├── (auth)/                 # login, lupa-password, reset-password
│   │   │   ├── login/page.tsx
│   │   │   └── layout.tsx
│   │   ├── (app)/                  # semua halaman ber-auth, berbagi AppShell
│   │   │   ├── layout.tsx          # AppShell (sidebar, header, dock); sesi dibaca di dalam <Suspense>
│   │   │   ├── mahasiswa/
│   │   │   │   ├── layout.tsx      # <RoleGate role="mahasiswa"> di dalam <Suspense>
│   │   │   │   ├── page.tsx        # dashboard
│   │   │   │   ├── krs/ · khs/ · perkuliahan/ · tugas/ · absensi/ · profil/
│   │   │   ├── dosen/
│   │   │   │   ├── layout.tsx      # <RoleGate role="dosen"> di dalam <Suspense>
│   │   │   │   ├── page.tsx
│   │   │   │   ├── kelas/[classId]/{materi,pengumuman,tugas,nilai,absensi,peserta}/
│   │   │   │   └── perwalian/
│   │   │   ├── admin/              # <RoleGate role="admin">
│   │   │   ├── pengumuman/ · notifikasi/ · pengaturan/
│   │   ├── api/                    # Route Handlers: PDF, ZIP download, CSV export, webhook
│   │   │   ├── krs/[krsId]/pdf/route.ts
│   │   │   ├── transkrip/pdf/route.ts
│   │   │   └── assignments/[id]/download-all/route.ts
│   │   ├── auth/callback/route.ts  # exchange code (reset password)
│   │   ├── globals.css · fonts.ts · layout.tsx · not-found.tsx · error.tsx
│   ├── features/                   # ★ logika per domain
│   │   ├── auth/ · krs/ · khs/ · courses/ · materials/ · assignments/
│   │   ├── submissions/ · gradebook/ · attendance/ · announcements/
│   │   ├── notifications/ · dashboard/ · admin/
│   │   └── <feature>/
│   │       ├── components/         # komponen khusus fitur (client/server)
│   │       ├── actions.ts          # "use server" — Server Actions (mutasi)
│   │       ├── queries.ts          # fungsi baca server-side (import "server-only")
│   │       ├── hooks.ts            # TanStack Query hooks (client)
│   │       ├── schemas.ts          # Zod schemas (shared)
│   │       ├── types.ts            # tipe turunan dari Database
│   │       ├── utils.ts            # fungsi murni (mis. detectScheduleClash) + *.test.ts
│   │       └── constants.ts
│   ├── components/
│   │   ├── ui/                     # shadcn (dikustom)
│   │   ├── reactbits/              # SpotlightCard, AnimatedList, ShinyText, BlurText, Dock, CountUp
│   │   ├── icons/animated-remix-icon.tsx
│   │   ├── layout/                 # AppShell, Sidebar, FloatingHeader, MobileDock, RoleSwitcher, ThemeToggle
│   │   └── shared/                 # StatusBadge, EmptyState, PageHeader, FileDropzone, BentoGrid, StatTile…
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts           # createBrowserClient<Database>
│   │   │   ├── server.ts           # createServerClient<Database> (cookies)
│   │   │   ├── proxy.ts            # updateSession() dipanggil dari src/proxy.ts
│   │   │   └── admin.ts            # service role — import "server-only", HANYA untuk fitur admin
│   │   ├── auth.ts                 # getUser(), requireUser(), requireRole()
│   │   ├── action.ts               # createAction() wrapper: zod + auth + error mapping
│   │   ├── motion.ts · utils.ts (cn) · format.ts (tanggal WIB, angka id-ID) · errors.ts
│   ├── config/                     # site.ts, nav.ts (menu per role + ikon), features.ts, env.ts (zod-validated env)
│   ├── stores/                     # zustand: ui-store.ts, krs-cart-store.ts
│   ├── providers/                  # QueryProvider, ThemeProvider, Toaster
│   ├── types/database.types.ts     # GENERATED — jangan edit manual
│   └── proxy.ts                    # refresh sesi + redirect per role (pengganti middleware.ts)
├── tests/e2e/                      # Playwright
└── .env.example
```

**Aturan impor:**
- `features/A` **tidak boleh** mengimpor internal `features/B/components`. Bagikan lewat `components/shared` atau `lib`.
- `lib/supabase/admin.ts` hanya boleh diimpor dari `features/admin/**` dan `supabase` scripts (ESLint `no-restricted-imports`).
- Alias path: `@/*` → `src/*`. Tidak ada impor relatif lebih dari `../`.

**Penamaan:** file `kebab-case.tsx`; komponen `PascalCase`; hook `useCamelCase`; Server Action `verbNounAction` (mis. `submitKrsAction`); tabel/kolom DB `snake_case`; route segmen Bahasa Indonesia (sesuai sitemap PRD).

---

## 3. Aturan TypeScript

`tsconfig.json` wajib:
```jsonc
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noFallthroughCasesInSwitch": true,
    "forceConsistentCasingInFileNames": true
  }
}
```
> `exactOptionalPropertyTypes` & `verbatimModuleSyntax` sengaja **tidak** diaktifkan: keduanya bentrok dengan kode komponen shadcn/React Bits yang disalin ke `src/`. Pakai `import type` secara manual (ESLint `consistent-type-imports`).

| Aturan | Detail |
|---|---|
| Tanpa `any` | ESLint `@typescript-eslint/no-explicit-any: error`. Pakai `unknown` + narrowing/Zod. |
| Tanpa non-null `!` | Kecuali dengan komentar alasan. |
| Tanpa `as` sembarangan | `as` hanya untuk hasil generated/ `as const`. Data eksternal → `schema.parse()`. |
| Tipe DB | `pnpm db:types` → `supabase gen types typescript --local > src/types/database.types.ts`. Helper: `Tables<'krs'>`, `TablesInsert<'submissions'>`, `Enums<'krs_status'>`. |
| Tipe turunan | `z.infer<typeof schema>` untuk input form; jangan duplikasi interface. |
| Return Server Action | Selalu `ActionResult<T>` (discriminated union), tidak pernah `throw` ke client. |
| Exhaustive check | `switch` atas enum memakai `assertNever(x)` di default. |
| Fungsi murni | Logika bisnis client (bentrok jadwal, kalkulasi nilai preview, batas SKS) di `utils.ts` + unit test. |

```ts
// src/lib/action.ts
import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { mapPostgrestError } from "@/lib/errors";
import type { Enums } from "@/types/database.types";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export function createAction<S extends z.ZodType, T>(opts: {
  schema: S;
  roles?: Enums<"user_role">[];
  handler: (input: z.infer<S>, ctx: { supabase: Awaited<ReturnType<typeof createClient>>; userId: string }) => Promise<T>;
}) {
  return async (raw: unknown): Promise<ActionResult<T>> => {
    const parsed = opts.schema.safeParse(raw);
    if (!parsed.success) return { ok: false, error: "Data tidak valid", fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]> };
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Sesi berakhir, silakan login ulang" };
    if (opts.roles) {
      const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
      if (!profile || !opts.roles.includes(profile.role)) return { ok: false, error: "Akses ditolak" };
    }
    try {
      return { ok: true, data: await opts.handler(parsed.data, { supabase, userId: user.id }) };
    } catch (e) {
      return { ok: false, error: mapPostgrestError(e) };
    }
  };
}
```

---

## 4. Aturan Next.js App Router

1. **Server Component default.** Tambah `"use client"` hanya untuk interaktivitas (state, event, motion, browser API). Dorong boundary client sedalam mungkin (leaf).
2. **Baca data di server** (`features/*/queries.ts` dengan `import "server-only"`) dan oper sebagai props. Fetch paralel dengan `Promise.all`.
3. **Mutasi via Server Actions** (`createAction`). Setelah sukses: `revalidatePath()` / `revalidateTag()` yang relevan, atau `queryClient.invalidateQueries` di client.
4. **Route Handlers** hanya untuk: file stream (PDF/ZIP/CSV), callback auth, webhook.
5. **Streaming**: setiap segmen punya `loading.tsx` (skeleton) dan `error.tsx`. Tile Bento independen dibungkus `<Suspense>` masing-masing.
6. **Cache Components (Next 16.5, `cacheComponents: true`)** — *baca `node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md` sebelum menulis kode auth/data.*
   - Membaca `cookies()`/`headers()` (termasuk membuat Supabase server client) **di luar `<Suspense>` adalah build error**. Setiap komponen yang membaca sesi/data per-user dirender di dalam `<Suspense fallback={<Skeleton/>}>`.
   - **Jangan** `await` sesi di top-level `layout.tsx` (menahan seluruh segmen). Dorong akses dinamis ke komponen di dalam boundary.
   - `getCurrentProfile()` di `lib/auth.ts` memakai React `cache()` (dedup per request). **Jangan** `'use cache: private'` untuk sesi: di dev ia menyajikan hasil lama per cookie sehingga data akun sebelumnya bisa muncul sesaat setelah Role Switcher.
   - Data per-user **tidak boleh** di `'use cache'` biasa kecuali fungsi internal (tidak di-export) yang menerima `userId` hasil resolusi sesi; tag dengan `cacheTag('<entitas>:<id>')` dan invalidasi di action via `updateTag()`. Jangan masukkan email/NIM/token ke cache key/tag.
   - Data publik/master (katalog mata kuliah, periode aktif) boleh `'use cache'` + `cacheLife('hours')`.
   - Bila sebuah route belum bisa mengikuti pola ini, sementara gunakan `export const instant = false` dengan komentar alasan.
7. **Metadata**: `generateMetadata` per halaman, judul format `"{Halaman} · Ivet Academic"`.
8. **Params**: `params`/`searchParams` adalah Promise — `const { classId } = await params;` dan validasi dengan Zod (`z.uuid()`), `notFound()` bila invalid. Gunakan type global `PageProps<'/dosen/kelas/[classId]'>` / `LayoutProps<'/'>`.
9. **Gambar & font**: `next/image`, `next/font`. Tidak ada `<img>` mentah kecuali signed URL preview dengan alasan.
10. **Proteksi route** (defense in depth):
    - `src/proxy.ts` (konvensi `middleware.ts` **sudah deprecated** di Next 16): refresh sesi Supabase, user tanpa sesi → `/login?next=…`, user login di `/login` → dashboard role. Proxy hanya cek ringan — **bukan** satu-satunya otorisasi.
    - Guard peran di server: komponen `<RoleGate role="dosen">` (di dalam `<Suspense>`) memanggil `requireRole()` → `redirect()` ke dashboard sendiri bila salah peran; setiap Server Action/Route Handler memverifikasi ulang sesi & peran.
    - RLS memastikan data tetap aman meski dua lapis di atas gagal.

---

## 5. Data Fetching & State

| Kebutuhan | Pakai |
|---|---|
| Data awal halaman | Server Component + `queries.ts` |
| Mutasi form sederhana | Server Action + `useActionState` / RHF `handleSubmit` → action → toast → `revalidatePath` |
| Interaksi intensif (gradebook inline, KRS add/remove, mark-read) | TanStack Query: `useQuery` dengan `initialData` dari server + `useMutation` optimistic (`onMutate` → rollback `onError` → `invalidate` `onSettled`) |
| Realtime (counter absensi, notifikasi, status KRS) | Supabase Realtime channel di hook client → `queryClient.setQueryData` |
| UI state lokal/global | Zustand (sidebar collapsed, command palette, KRS cart *preview*) — **bukan** sumber kebenaran data |

Query key konvensi: `['gradebook', classId]`, `['krs', periodId]`, `['notifications']`. Definisikan di `features/*/hooks.ts` sebagai factory `gradebookKeys.byClass(id)`.

---

## 6. Form & Validasi

- Satu skema Zod di `features/*/schemas.ts`, dipakai di RHF (`zodResolver`) **dan** di Server Action.
- Pesan error Zod dalam Bahasa Indonesia (custom `errorMap`/`z.config` locale).
- Contoh batas: judul 3–200, catatan penolakan KRS ≥ 10, skor 0–max_score, token `/^[A-HJ-NP-Z2-9]{6}$/`.
- Tombol submit: disabled + loading saat `isSubmitting`; cegah double submit.
- Error server → `form.setError` per field dari `fieldErrors`; error umum → toast.

---

## 7. Supabase — Aturan Wajib

### 7.1 Client
```ts
// src/lib/supabase/server.ts
import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";
import { env } from "@/config/env";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* dipanggil dari RSC */ } },
    },
  });
}
```
- **Otorisasi di server pakai `supabase.auth.getUser()`** (atau `getClaims()` yang memverifikasi JWT) — **jangan** `getSession()` untuk keputusan akses.
- Browser client hanya memakai anon key. **Service role key tidak pernah** ada di kode client / variabel `NEXT_PUBLIC_*`.

### 7.2 Migration
- Semua perubahan skema lewat `supabase migration new <nama>` → commit. **Dilarang** mengubah skema produksi via dashboard.
- Migration yang sudah di-merge tidak diedit; buat migration baru.
- Setelah migration: `pnpm db:reset` (lokal) → `pnpm db:types` → commit tipe.

### 7.3 Kebijakan RLS
1. `alter table … enable row level security` untuk **setiap** tabel baru, di migration yang sama.
2. Default deny: tanpa policy = tanpa akses. Tulis policy per operasi (`select`/`insert`/`update`/`delete`) dan per peran (`to authenticated`). Tidak ada policy untuk `anon` kecuali eksplisit.
3. Gunakan fungsi helper `security definer` (`is_admin()`, `is_class_lecturer()`, `is_enrolled()`, `is_advisor_of()`) — hindari subquery rekursif ke `profiles` di policy `profiles`.
4. Bungkus `auth.uid()` dengan `(select auth.uid())` agar dievaluasi sekali per query (performa).
5. `update` selalu punya `using` **dan** `with check`.
6. Transisi status sensitif (KRS submit/approve, buka/tutup absensi, check-in, finalisasi) **hanya** via RPC `security definer` yang memvalidasi aktor — client tidak diberi policy `update` atas kolom status.
7. Fungsi `security definer`: `set search_path = ''`, nama objek ter-kualifikasi (`public.x`), validasi `auth.uid()` di awal, `revoke execute … from anon`.
8. Kolom yang tidak boleh diubah pemilik (role, NIM, skor oleh mahasiswa) dijaga dengan **trigger** (lihat PRD §6.4).
9. Index setiap kolom yang dipakai di policy (`student_id`, `class_id`, `lecturer_id`, `advisor_id`).
10. **Setiap policy punya test pgTAP** di `supabase/tests/` yang membuktikan: pemilik bisa, peran lain tidak bisa, anon tidak bisa.

```sql
-- contoh test pgTAP
select plan(3);
select tests.authenticate_as('mahasiswa_a');
select results_eq($$ select count(*)::int from public.submissions where student_id = tests.get_supabase_uid('mahasiswa_b') $$, array[0], 'mahasiswa tidak bisa melihat submission orang lain');
select throws_ok($$ update public.grades set mid_score = 100 $$, null, 'mahasiswa tidak bisa mengubah nilai');  -- 0 rows / error
select tests.authenticate_as('dosen_pengampu');
select isnt_empty($$ select * from public.submissions $$, 'dosen pengampu melihat submission kelasnya');
select * from finish();
```

### 7.4 Storage
- Bucket privat (`materials`, `submissions`) → akses via **signed URL** (`createSignedUrl(path, 3600)`) yang dibuat di server setelah cek otorisasi. Tidak pernah `getPublicUrl` untuk bucket privat.
- Path wajib mengikuti konvensi PRD §6.8 karena policy storage membaca segmen folder.
- Validasi upload 3 lapis: (a) client — ekstensi, MIME, ukuran sebelum upload; (b) bucket — `file_size_limit` & `allowed_mime_types`; (c) server action — cek ulang metadata & `assignment.allowed_extensions/max_file_mb` sebelum menulis baris `submissions`.
- Nama file disanitasi (`slugify`, maks 100 karakter, prefix timestamp/uuid). Hapus file lama saat resubmit/hapus materi (di action yang sama; bila gagal, rollback baris DB).
- Upload langsung dari browser ke Storage (dengan sesi user, RLS storage berlaku) lalu panggil Server Action untuk mencatat metadata.

### 7.5 Realtime
Subscribe hanya dengan filter (`filter: 'session_id=eq.<id>'`), unsubscribe di cleanup `useEffect`. RLS berlaku pada event.

---

## 8. Keamanan

| Area | Aturan |
|---|---|
| Env | `src/config/env.ts` memvalidasi env dengan Zod saat boot; `.env.local` tidak di-commit; `.env.example` selalu diperbarui. |
| Secrets | `SUPABASE_SERVICE_ROLE_KEY`, `DEMO_*_PASSWORD` hanya di server (`import "server-only"`). |
| Input | Semua input dari client divalidasi Zod di server, termasuk params URL. |
| XSS | Dilarang `dangerouslySetInnerHTML`. Konten markdown (instruksi tugas, pengumuman) dirender dengan `react-markdown` + `rehype-sanitize`, link `rel="noopener noreferrer"`. |
| CSRF | Server Actions (POST + origin check bawaan Next). Route handler mutasi wajib cek `Origin`. |
| Header | `next.config.ts`: CSP (izinkan domain Supabase & YouTube embed), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self)` (scan QR). |
| Rate limit | Check-in (5 gagal/5 menit, di DB), login (Supabase Auth rate limit), upload (maks 10/menit per user via tabel/Upstash). |
| Auth | Tidak ada self-signup (disable di Supabase). Password min. 8 karakter. Pesan login error generik. |
| Enumeration | Jangan bocorkan "email tidak terdaftar"; jangan ekspos UUID orang lain yang tidak perlu. |
| Audit | Aksi kritis menulis `audit_logs` (approve/reject KRS, finalisasi nilai, ubah absensi manual, ubah akun). |
| PII | Jangan log NIM/nilai/email ke console/Sentry; scrub di `beforeSend`. |
| Dependency | `pnpm audit` di CI; tidak menambah dependency tanpa alasan di PR. |

---

## 9. Role Switcher (Mode Demo)

- Aktif hanya bila `NEXT_PUBLIC_DEMO_MODE === "true"`; di produksi komponen tidak dirender **dan** server action menolak (`if (!env.DEMO_MODE) return { ok:false }`).
- Mekanisme: `switchRoleAction(role)` → `supabase.auth.signOut()` → `signInWithPassword` dengan kredensial akun demo peran tsb (dari env server) → `queryClient.clear()` di client → `router.replace('/<role>')`.
- **Dilarang** memalsukan peran di client state/cookie custom/localStorage. Peran selalu dari `profiles.role` sesi asli, sehingga RLS & guard diuji secara nyata.
- UI: dropdown di header (`RiUserSharedLine`), item Mahasiswa / Dosen / Admin dengan peran aktif bertanda check, badge gold "DEMO".

---

## 10. UI/UX Implementation Rules

- Gunakan komponen dari `components/ui` & `components/shared`; jangan membuat varian tombol baru inline.
- Setiap halaman: `<PageHeader title description actions />`, `loading.tsx`, empty state, error state.
- Setiap aksi destruktif/irreversibel (hapus materi, tolak KRS, finalisasi nilai, tutup sesi) → `AlertDialog` konfirmasi.
- Setiap mutasi → feedback (toast/inline) dalam < 100 ms (optimistic) atau loading state.
- Format: tanggal WIB `d MMM yyyy, HH.mm` (`format.ts`), angka `Intl.NumberFormat('id-ID')`, IPK 2 desimal koma (`3,67`).
- Mobile-first; uji di 390 px dan 1440 px.
- Semua teks UI Bahasa Indonesia, kalimat ringkas, sapaan "Anda".

---

## 11. Error Handling & Logging

- `mapPostgrestError()` memetakan kode Postgres ke pesan ramah: `42501` → "Akses ditolak", `23505` → "Data sudah ada", `P0001` → pesan dari `raise exception`, `23503` → "Data masih digunakan".
- RPC yang mengembalikan `jsonb {ok, code, message}` (mis. `check_in_attendance`) dipetakan langsung ke UI per `code`.
- Error tak terduga → `error.tsx` + Sentry (tanpa PII).
- Jangan menelan error diam-diam (`catch {}` tanpa alasan dilarang kecuali `setAll` cookies di RSC).

---

## 12. Testing

| Jenis | Cakupan minimum | Tool |
|---|---|---|
| Unit | `features/*/utils.ts`: bentrok jadwal, batas SKS, kalkulasi nilai, konversi huruf, validasi file | Vitest |
| Komponen | `FileDropzone`, `GradeCell`, `ScheduleTimeline`, `AnimatedRemixIcon` (reduced motion) | Testing Library |
| Database | Semua policy RLS + RPC (`submit_krs`, `review_krs`, `check_in_attendance`, `compute_grade`) | pgTAP (`supabase test db`) |
| E2E | Alur kritis: login per peran, KRS isi→ajukan→setujui, tugas buat→kumpul→nilai, absensi buka→check-in→tutup, gradebook→finalisasi→KHS | Playwright (seed DB lokal) |
| A11y | Halaman utama tiap peran | `@axe-core/playwright` |

CI (GitHub Actions): `pnpm lint` → `pnpm typecheck` → `pnpm test` → `supabase db reset && supabase test db` → `pnpm build` → Playwright.

---

## 13. Git & Workflow

- Branch: `main` (produksi), `dev`, fitur `feat/<modul>-<ringkas>`, perbaikan `fix/…`.
- Commit: Conventional Commits — `feat(krs): validasi bentrok jadwal`, `fix(rls): …`, `chore(db): …`.
- PR kecil per task Task.md; deskripsi memuat ID task & FR dari PRD, screenshot light/dark.
- Scripts `package.json`: `dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `db:start`, `db:reset`, `db:types`, `db:test`.

---

## 14. Definition of Done (per fitur)

- [ ] Sesuai FR di PRD (ID disebut di PR/commit).
- [ ] Berfungsi end-to-end dengan data seed; **tidak ada** tombol/link mati atau data hardcoded.
- [ ] RLS + test pgTAP untuk tabel/policy baru; akses peran lain terbukti ditolak.
- [ ] Validasi Zod client & server; error ditampilkan ramah.
- [ ] Loading, empty, error state ada.
- [ ] Token desain, Remix Icon (`AnimatedRemixIcon` untuk interaktif), motion preset sesuai Skill.md; light & dark mode dicek.
- [ ] Responsif 390 px & 1440 px; keyboard & screen reader dasar lolos; reduced motion dihormati.
- [ ] `lint`, `typecheck`, `test` lulus; tidak ada `any`, `console.log`, `TODO` tanpa issue.
- [ ] Checkbox Task.md diperbarui.

---

## 15. Panduan Khusus AI Coding Agent

1. **Sebelum mulai:** baca PRD (FR terkait), Skill.md (komponen/token), Task.md (task berikutnya yang belum dicentang). Kerjakan **satu task** atau satu kelompok task kecil per sesi.
2. **Jangan berimprovisasi scope.** Fitur di luar PRD → catat sebagai usulan, jangan dibuat. Ambiguitas → tanyakan, atau pilih opsi paling sederhana yang konsisten dengan PRD dan tulis asumsinya.
3. **Urutan implementasi fitur:** migration + RLS + test DB → `pnpm db:types` → schemas Zod → queries/actions → komponen UI → wiring → state loading/empty/error → test → centang Task.md.
4. **Jangan** menonaktifkan RLS, memakai service role untuk "memperbaiki" error izin, menambah `// @ts-ignore`, atau menurunkan aturan lint. Perbaiki akar masalahnya (policy/tipe).
5. **Jangan** membuat file mock data di `src/`. Butuh data → tambah ke `supabase/seed.sql`.
6. **Gunakan ulang** komponen yang sudah ada; cari dulu di `components/shared` & `features/*/components` sebelum membuat baru.
7. **Jaga konsistensi nama** dengan skema DB (PRD §6) dan sitemap (PRD §3). Jika skema perlu berubah, buat migration baru **dan** perbarui PRD §6.
8. **Laporkan dengan jujur:** apa yang selesai, apa yang belum, test yang gagal beserta output. Jangan centang Task.md bila DoD belum terpenuhi.
9. **Keamanan > kecepatan.** Ragu soal akses → default deny.
