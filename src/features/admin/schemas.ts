import { z } from "zod";

import { fromWibInput } from "@/features/teaching/assignment-rules";
import { DAYS } from "@/lib/schedule";

const uuid = z.uuid();
const optUuid = z.union([z.uuid(), z.literal(""), z.null()]).transform((v) => (v ? v : null));
const wibDateTime = z
  .string()
  .refine((v) => fromWibInput(v) !== null, { error: "Tanggal & jam wajib diisi" });
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Tanggal wajib diisi" });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: "Format jam HH:MM" });

// ---------------------------------------------------------------- Periode (FR-ADM-01)
export const periodSchema = z
  .object({
    id: uuid.optional(),
    code: z
      .string()
      .trim()
      .regex(/^\d{5}$/, { error: "Kode 5 digit, mis. 20262" }),
    academicYear: z
      .string()
      .trim()
      .regex(/^\d{4}\/\d{4}$/, { error: "Format 2026/2027" }),
    semester: z.enum(["ganjil", "genap", "pendek"]),
    name: z.string().trim().min(3, { error: "Nama minimal 3 karakter" }).max(80),
    startDate: date,
    endDate: date,
    krsOpenAt: wibDateTime,
    krsCloseAt: wibDateTime,
  })
  .refine((p) => p.endDate > p.startDate, {
    error: "Tanggal selesai harus setelah tanggal mulai",
    path: ["endDate"],
  })
  .refine((p) => (fromWibInput(p.krsCloseAt) ?? "") > (fromWibInput(p.krsOpenAt) ?? ""), {
    error: "Penutupan KRS harus setelah pembukaan",
    path: ["krsCloseAt"],
  });
export type PeriodInput = z.infer<typeof periodSchema>;

// ---------------------------------------------------------------- Fakultas & prodi
export const facultySchema = z.object({
  id: uuid.optional(),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, { error: "Kode 2–10 huruf/angka" }),
  name: z.string().trim().min(3, { error: "Nama minimal 3 karakter" }).max(120),
});

export const programSchema = z.object({
  id: uuid.optional(),
  facultyId: uuid,
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{2,10}$/, { error: "Kode 2–10 huruf/angka" }),
  name: z.string().trim().min(3, { error: "Nama minimal 3 karakter" }).max(120),
  degree: z.enum(["D3", "D4", "S1", "S2"]),
  totalCredits: z.coerce.number().int().min(1).max(200),
});

// ---------------------------------------------------------------- Mata kuliah (FR-ADM-02)
export const courseSchema = z.object({
  id: uuid.optional(),
  studyProgramId: uuid,
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,5}\d{3}$/, { error: "Format kode mis. PIF505" }),
  name: z.string().trim().min(3, { error: "Nama minimal 3 karakter" }).max(120),
  credits: z.coerce.number().int().min(1, { error: "SKS 1–6" }).max(6, { error: "SKS 1–6" }),
  recommendedSemester: z.union([z.coerce.number().int().min(1).max(8), z.null()]),
  description: z.string().trim().max(2000).optional(),
  /** Satu topik per baris; baris ke-n = pertemuan n (maks. 16). */
  syllabusText: z.string().max(8000),
});

/** "Topik 1\nTopik 2" → [{meeting:1, topic}], baris kosong dilewati tetapi nomor pertemuan tetap. */
export function syllabusFromText(text: string): { meeting: number; topic: string }[] {
  return text
    .split(/\r?\n/)
    .slice(0, 16)
    .map((t, i) => ({ meeting: i + 1, topic: t.trim() }))
    .filter((x) => x.topic.length > 0)
    .map((x) => ({ ...x, topic: x.topic.slice(0, 200) }));
}

export function syllabusToText(items: { meeting: number; topic: string }[]): string {
  const lines = Array.from({ length: 16 }, () => "");
  for (const s of items) if (s.meeting >= 1 && s.meeting <= 16) lines[s.meeting - 1] = s.topic;
  let end = lines.length;
  while (end > 0 && !lines[end - 1]) end--;
  return lines.slice(0, end).join("\n");
}

// ---------------------------------------------------------------- Penawaran kelas (FR-ADM-02)
export const classSchema = z
  .object({
    id: uuid.optional(),
    courseId: uuid,
    periodId: uuid,
    lecturerId: z.uuid({ error: "Pilih dosen pengampu" }),
    className: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{1,3}$/, { error: "Nama kelas 1–3 karakter, mis. A" }),
    day: z.enum(DAYS as [string, ...string[]]),
    startTime: time,
    endTime: time,
    room: z.string().trim().min(2, { error: "Ruang wajib diisi" }).max(60),
    capacity: z.coerce.number().int().min(1, { error: "Kapasitas minimal 1" }).max(200),
  })
  .refine((c) => c.endTime > c.startTime, {
    error: "Jam selesai harus setelah jam mulai",
    path: ["endTime"],
  });

// ---------------------------------------------------------------- Pengguna (FR-ADM-03)
export const ROLES = ["mahasiswa", "dosen", "admin"] as const;

export const userSchema = z
  .object({
    role: z.enum(ROLES),
    fullName: z.string().trim().min(2, { error: "Nama minimal 2 karakter" }).max(120),
    email: z.email({ error: "Email tidak valid" }).trim().toLowerCase(),
    nim: z.string().trim().max(20).optional(),
    nidn: z.string().trim().max(20).optional(),
    studyProgramId: optUuid,
    advisorId: optUuid,
    entryYear: z.union([z.coerce.number().int().min(2000).max(2100), z.null()]),
    currentSemester: z.union([z.coerce.number().int().min(1).max(14), z.null()]),
  })
  .refine((u) => u.role !== "mahasiswa" || /^\d{8,15}$/.test(u.nim ?? ""), {
    error: "NIM 8–15 digit",
    path: ["nim"],
  })
  .refine((u) => u.role !== "mahasiswa" || u.studyProgramId, {
    error: "Pilih program studi",
    path: ["studyProgramId"],
  })
  .refine((u) => u.role !== "dosen" || !u.nidn || /^\d{10}$/.test(u.nidn), {
    error: "NIDN 10 digit",
    path: ["nidn"],
  });
export type UserInput = z.infer<typeof userSchema>;

export const RELIGIONS = ["Islam", "Kristen", "Katolik", "Hindu", "Buddha", "Konghucu"] as const;

export const updateUserSchema = z.object({
  id: uuid,
  fullName: z.string().trim().min(2).max(120),
  studyProgramId: optUuid,
  advisorId: optUuid,
  currentSemester: z.union([z.coerce.number().int().min(1).max(14), z.null()]),
  // Data pribadi (tabel profile_private, hanya admin & pemilik yang bisa membaca)
  nik: z.union([z.string().regex(/^[0-9]{16}$/, "NIK harus 16 digit angka"), z.literal("")]),
  religion: z.enum(["", ...RELIGIONS]),
  gender: z.enum(["", "L", "P"]),
  birthPlace: z.union([z.string().trim().min(2, "Minimal 2 karakter").max(80), z.literal("")]),
  birthDate: z.union([z.iso.date("Tanggal tidak valid"), z.literal("")]),
});

export const CSV_USER_HEADER = [
  "role",
  "nama",
  "email",
  "nim",
  "nidn",
  "prodi",
  "dosen_wali",
  "angkatan",
  "semester",
] as const;

export type CsvUserRow = { line: number; input: UserInput };
export type CsvUserResult = { rows: CsvUserRow[]; errors: { line: number; message: string }[] };

/**
 * Impor CSV pengguna. Kolom: role, nama, email, nim, nidn, prodi (kode), dosen_wali (email/NIDN), angkatan, semester.
 * `lookups` memetakan kode prodi & email/NIDN dosen ke id.
 */
export function mapUserCsv(
  table: string[][],
  lookups: { programs: ReadonlyMap<string, string>; lecturers: ReadonlyMap<string, string> },
): CsvUserResult {
  const [header, ...body] = table;
  const norm = (header ?? []).map((h) => h.trim().toLowerCase());
  const col = (k: (typeof CSV_USER_HEADER)[number]) => norm.indexOf(k);
  const missing = (["role", "nama", "email"] as const).filter((k) => col(k) < 0);
  if (missing.length) {
    return { rows: [], errors: [{ line: 1, message: `Kolom wajib tidak ada: ${missing.join(", ")}` }] };
  }
  const rows: CsvUserRow[] = [];
  const errors: CsvUserResult["errors"] = [];
  const seen = new Set<string>();
  body.forEach((r, i) => {
    const line = i + 2;
    const get = (k: (typeof CSV_USER_HEADER)[number]) => (col(k) >= 0 ? (r[col(k)] ?? "").trim() : "");
    const prodi = get("prodi").toUpperCase();
    const wali = get("dosen_wali").toLowerCase();
    const programId = prodi ? lookups.programs.get(prodi) : undefined;
    const advisorId = wali ? lookups.lecturers.get(wali) : undefined;
    if (prodi && !programId) return void errors.push({ line, message: `Kode prodi ${prodi} tidak dikenal` });
    if (wali && !advisorId) return void errors.push({ line, message: `Dosen wali ${wali} tidak ditemukan` });
    const parsed = userSchema.safeParse({
      role: get("role").toLowerCase(),
      fullName: get("nama"),
      email: get("email"),
      nim: get("nim") || undefined,
      nidn: get("nidn") || undefined,
      studyProgramId: programId ?? null,
      advisorId: advisorId ?? null,
      entryYear: get("angkatan") ? get("angkatan") : null,
      currentSemester: get("semester") ? get("semester") : null,
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return void errors.push({
        line,
        message: `${issue?.path.join(".") || "baris"}: ${issue?.message ?? "tidak valid"}`,
      });
    }
    if (seen.has(parsed.data.email))
      return void errors.push({ line, message: `Email ${parsed.data.email} duplikat di file` });
    seen.add(parsed.data.email);
    rows.push({ line, input: parsed.data });
  });
  return { rows, errors };
}

// ---------------------------------------------------------------- Pengumuman kampus (FR-ADM-04)
export const campusAnnouncementSchema = z.object({
  id: uuid.optional(),
  title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
  body: z.string().trim().min(1, { error: "Isi wajib diisi" }).max(10_000),
  audience: z.enum(["all", "mahasiswa", "dosen"]),
  pinned: z.boolean(),
});

/** Password sementara acak (dikirim admin ke pengguna; pengguna wajib menggantinya lewat lupa/ganti password). */
export function temporaryPassword(
  rand: (n: number) => number = (n) => Math.floor(Math.random() * n),
): string {
  const sets = ["ABCDEFGHJKLMNPQRSTUVWXYZ", "abcdefghijkmnpqrstuvwxyz", "23456789", "!@#$%*?"];
  const all = sets.join("");
  const chars = sets.map((s) => s[rand(s.length)] ?? "A");
  while (chars.length < 14) chars.push(all[rand(all.length)] ?? "a");
  for (let i = chars.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [chars[i], chars[j]] = [chars[j] ?? "", chars[i] ?? ""];
  }
  return chars.join("");
}
