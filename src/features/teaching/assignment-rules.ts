import { z } from "zod";

import { EXTENSION_MIME } from "@/features/assignments/rules";

/** Ekstensi yang dapat dipilih dosen = yang dikenali bucket `submissions`. */
export const ASSIGNMENT_EXTENSIONS = Object.keys(EXTENSION_MIME) as readonly string[];

const WIB_OFFSET = "+07:00";

/** "2026-12-30T23:59" (input datetime-local, WIB) → ISO UTC. null bila tidak valid. */
export function fromWibInput(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00${WIB_OFFSET}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** ISO → "YYYY-MM-DDTHH:mm" dalam WIB, untuk value input datetime-local. */
export function toWibInput(iso: string): string {
  const d = new Date(new Date(iso).getTime() + 7 * 3600_000);
  return d.toISOString().slice(0, 16);
}

export const assignmentFormSchema = z.object({
  classId: z.uuid(),
  title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
  instructions: z.string().trim().min(10, { error: "Instruksi minimal 10 karakter" }).max(20_000),
  meeting: z.union([z.coerce.number().int().min(1).max(16), z.null()]),
  dueAt: z.string().refine((v) => fromWibInput(v) !== null, { error: "Tanggal & jam tenggat wajib diisi" }),
  maxScore: z.coerce.number().positive({ error: "Skor maksimal harus > 0" }).max(999),
  weight: z.coerce.number().positive({ error: "Bobot harus > 0" }).max(100),
  allowedExtensions: z
    .array(z.string().refine((e) => ASSIGNMENT_EXTENSIONS.includes(e)))
    .min(1, { error: "Pilih minimal satu tipe file" }),
  maxFileMb: z.coerce.number().int().min(1, { error: "Minimal 1 MB" }).max(50, { error: "Maksimal 50 MB" }),
  allowLate: z.boolean(),
  isPublished: z.boolean(),
});
export type AssignmentFormInput = z.infer<typeof assignmentFormSchema>;

export const gradeSubmissionSchema = z.object({
  submissionId: z.uuid(),
  score: z.coerce.number().min(0, { error: "Skor tidak boleh negatif" }),
  feedback: z.string().trim().max(5000).optional(),
});

/** Status pengumpulan per peserta untuk tabel review. */
export type ReviewStatus = "graded" | "submitted" | "late" | "missing";

export function reviewStatus(sub: { status: "submitted" | "late" | "graded" } | null): ReviewStatus {
  return sub ? sub.status : "missing";
}

/** Nama file di dalam ZIP: NIM_Nama_namaasli.ext, aman untuk semua OS & unik. */
export function zipEntryName(nim: string, name: string, fileName: string, taken: Set<string>): string {
  const clean = (s: string) =>
    s
      .normalize("NFKD")
      .replace(/[^\w.-]+/g, "_")
      .replace(/_+/g, "_")
      .replace(/^_|_$/g, "");
  const base = `${clean(nim)}_${clean(name)}_${clean(fileName) || "berkas"}`.slice(0, 180);
  let out = base;
  for (let i = 2; taken.has(out.toLowerCase()); i++) {
    const dot = base.lastIndexOf(".");
    out = dot > 0 ? `${base.slice(0, dot)}_${i}${base.slice(dot)}` : `${base}_${i}`;
  }
  taken.add(out.toLowerCase());
  return out;
}
