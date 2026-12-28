import { z } from "zod";

/*
 * Aturan akademik yang diatur BAAK (PRD §8 #1–#2). Validasi di sini sama dengan RPC
 * `set_grade_scale` / `set_academic_rules` di DB — klien memberi pesan lebih awal, DB tetap penjaga.
 */

export const gradeRowSchema = z.object({
  letter: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-E][A-E+-]?$/, "Huruf A–E, mis. A, AB, B+"),
  minScore: z.coerce.number().min(0, "Minimal 0").max(100, "Maksimal 100"),
  point: z.coerce.number().min(0, "Minimal 0").max(4, "Maksimal 4"),
});
export type GradeRow = z.infer<typeof gradeRowSchema>;

export const creditRowSchema = z.object({
  minIps: z.coerce.number().min(0, "Minimal 0").max(4, "Maksimal 4"),
  maxCredits: z.coerce.number().int("Bilangan bulat").min(1, "Minimal 1").max(30, "Maksimal 30"),
});
export type CreditRow = z.infer<typeof creditRowSchema>;

/** Pesan galat skala nilai, atau null bila valid. Urutan baris bebas. */
export function gradeScaleProblem(rows: readonly GradeRow[]): string | null {
  if (rows.length < 2 || rows.length > 12) return "Skala nilai harus berisi 2–12 tingkat";
  if (new Set(rows.map((r) => r.letter)).size !== rows.length) return "Huruf tidak boleh kembar";
  if (new Set(rows.map((r) => r.minScore)).size !== rows.length) return "Nilai minimum tidak boleh kembar";
  if (!rows.some((r) => r.minScore === 0)) return "Harus ada tingkat dengan nilai minimum 0";
  const sorted = [...rows].sort((a, b) => b.minScore - a.minScore);
  if (sorted.some((r, i) => i > 0 && r.point > (sorted[i - 1]?.point ?? r.point)))
    return "Bobot harus menurun mengikuti nilai minimum";
  return null;
}

/** Pesan galat batas SKS, atau null bila valid. */
export function creditRulesProblem(rows: readonly CreditRow[]): string | null {
  if (rows.length < 1 || rows.length > 10) return "Aturan batas SKS harus berisi 1–10 tingkat";
  if (new Set(rows.map((r) => r.minIps)).size !== rows.length) return "IPS minimum tidak boleh kembar";
  if (!rows.some((r) => r.minIps === 0)) return "Harus ada tingkat dengan IPS minimum 0,00";
  const sorted = [...rows].sort((a, b) => b.minIps - a.minIps);
  if (sorted.some((r, i) => i > 0 && r.maxCredits > (sorted[i - 1]?.maxCredits ?? r.maxCredits)))
    return "Batas SKS harus menurun mengikuti IPS";
  return null;
}

export const gradeScaleSchema = z.object({ rows: z.array(gradeRowSchema) }).superRefine((v, ctx) => {
  const p = gradeScaleProblem(v.rows);
  if (p) ctx.addIssue({ code: "custom", message: p, path: ["rows"] });
});

export const academicRulesSchema = z
  .object({
    defaultMaxCredits: z.coerce.number().int("Bilangan bulat").min(1, "Minimal 1").max(30, "Maksimal 30"),
    examMinAttendance: z.coerce.number().int("Bilangan bulat").min(0, "Minimal 0").max(100, "Maksimal 100"),
    edomMinResponses: z.coerce.number().int("Bilangan bulat").min(1, "Minimal 1").max(20, "Maksimal 20"),
    creditRows: z.array(creditRowSchema),
  })
  .superRefine((v, ctx) => {
    const p = creditRulesProblem(v.creditRows);
    if (p) ctx.addIssue({ code: "custom", message: p, path: ["creditRows"] });
  });

/** Rentang skor tiap huruf untuk tampilan, mis. "75,00–84,99" (urut nilai tertinggi dulu). */
export function gradeRanges(rows: readonly GradeRow[]): (GradeRow & { maxScore: number })[] {
  const sorted = [...rows].sort((a, b) => b.minScore - a.minScore);
  return sorted.map((r, i) => ({
    ...r,
    maxScore: i === 0 ? 100 : Math.round(((sorted[i - 1]?.minScore ?? 100) - 0.01) * 100) / 100,
  }));
}
