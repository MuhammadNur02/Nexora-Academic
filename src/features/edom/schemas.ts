import { z } from "zod";

export const submitEdomSchema = z.object({
  classId: z.uuid(),
  scores: z.record(
    z.string().regex(/^\d+$/),
    z.coerce.number().int().min(1, "Pilih 1–5").max(5, "Pilih 1–5"),
  ),
  comment: z.string().trim().max(1000, "Maksimal 1.000 karakter").optional(),
});
export type SubmitEdomInput = z.infer<typeof submitEdomSchema>;

export const setEdomOpenSchema = z.object({ periodId: z.uuid(), open: z.boolean() });

/** Pertanyaan aktif yang belum dinilai (untuk pesan galat di klien). */
export function missingQuestions(questionIds: readonly number[], scores: Record<string, number>): number[] {
  return questionIds.filter((id) => {
    const v = scores[String(id)];
    return !(typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5);
  });
}
