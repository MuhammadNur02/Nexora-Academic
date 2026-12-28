import { z } from "zod";

import { fromWibInput } from "@/features/teaching/assignment-rules";

export type QuizKind = "kuis" | "uts" | "uas";
export type QuestionKind = "mcq" | "true_false" | "essay";
export type AttemptStatus = "in_progress" | "submitted";

export const quizKindLabel: Record<QuizKind, string> = { kuis: "Kuis", uts: "UTS", uas: "UAS" };
export const questionKindLabel: Record<QuestionKind, string> = {
  mcq: "Pilihan ganda",
  true_false: "Benar / Salah",
  essay: "Esai",
};
export const TRUE_FALSE_OPTIONS = ["Benar", "Salah"] as const;
export const OPTION_KEYS = ["A", "B", "C", "D", "E", "F"] as const;

/** Komponen nilai yang diisi dari ujian (UTS → mid_score, UAS → final_score). */
export const gradeColumnForKind: Record<QuizKind, "mid_score" | "final_score" | null> = {
  kuis: null,
  uts: "mid_score",
  uas: "final_score",
};

export type QuizWindow = "upcoming" | "open" | "closed";

export function quizWindow(q: { opensAt: string; closesAt: string }, nowMs: number): QuizWindow {
  if (nowMs < Date.parse(q.opensAt)) return "upcoming";
  if (nowMs >= Date.parse(q.closesAt)) return "closed";
  return "open";
}

export type StudentQuizState = "upcoming" | "available" | "in_progress" | "submitted" | "missed";

/** Status kuis dari sudut pandang mahasiswa. Pengerjaan yang waktunya habis dianggap terkumpul. */
export function studentQuizState(
  q: { opensAt: string; closesAt: string },
  attempt: { status: AttemptStatus; deadlineAt: string } | null,
  nowMs: number,
): StudentQuizState {
  if (attempt) {
    if (attempt.status === "submitted") return "submitted";
    return nowMs <= Date.parse(attempt.deadlineAt) ? "in_progress" : "submitted";
  }
  const w = quizWindow(q, nowMs);
  if (w === "upcoming") return "upcoming";
  return w === "open" ? "available" : "missed";
}

/** "05:07" atau "1:05:07". */
export function formatCountdown(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export type DraftAnswer = { choice: number | null; essay: string | null };

/** Soal dianggap terjawab bila ada pilihan, atau esai berisi teks. */
export function isAnswered(kind: QuestionKind, a: DraftAnswer | undefined): boolean {
  if (!a) return false;
  return kind === "essay" ? Boolean(a.essay?.trim()) : a.choice !== null;
}

/** Skor mentah → skala 0–100 (dua desimal), untuk komponen UTS/UAS di gradebook. */
export function toHundred(score: number, maxScore: number): number {
  if (maxScore <= 0) return 0;
  return Math.round((Math.min(score, maxScore) / maxScore) * 10_000) / 100;
}

// ---------------------------------------------------------------- skema form
const wibDateTime = (label: string) =>
  z.string().refine((v) => fromWibInput(v) !== null, { error: `${label} wajib diisi` });

export const quizFormSchema = z
  .object({
    classId: z.uuid(),
    kind: z.enum(["kuis", "uts", "uas"]),
    title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
    description: z.string().trim().max(4000),
    opensAt: wibDateTime("Waktu dibuka"),
    closesAt: wibDateTime("Waktu ditutup"),
    durationMinutes: z.coerce
      .number()
      .int()
      .min(5, { error: "Durasi minimal 5 menit" })
      .max(300, { error: "Durasi maksimal 300 menit" }),
    shuffleQuestions: z.boolean(),
    showScore: z.boolean(),
  })
  .refine((v) => (fromWibInput(v.closesAt) ?? "") > (fromWibInput(v.opensAt) ?? ""), {
    error: "Waktu ditutup harus setelah waktu dibuka",
    path: ["closesAt"],
  });
export type QuizFormInput = z.infer<typeof quizFormSchema>;

const prompt = z.string().trim().min(3, { error: "Pertanyaan minimal 3 karakter" }).max(4000);
const points = z.coerce
  .number()
  .positive({ error: "Poin harus > 0" })
  .max(100, { error: "Poin maksimal 100" });

export const questionSchema = z
  .object({
    quizId: z.uuid(),
    id: z.uuid().optional(),
    kind: z.enum(["mcq", "true_false", "essay"]),
    prompt,
    points,
    options: z.array(z.string().trim().max(500)).max(6),
    correctIndex: z.number().int().min(0).max(5).nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === "mcq") {
      const filled = v.options.filter(Boolean);
      if (filled.length < 2 || filled.length !== v.options.length) {
        ctx.addIssue({
          code: "custom",
          path: ["options"],
          message: "Isi 2–6 pilihan jawaban tanpa yang kosong",
        });
      }
      if (v.correctIndex === null || v.correctIndex >= v.options.length) {
        ctx.addIssue({ code: "custom", path: ["correctIndex"], message: "Tandai satu kunci jawaban" });
      }
    } else if (v.kind === "true_false") {
      if (v.correctIndex === null || v.correctIndex > 1) {
        ctx.addIssue({
          code: "custom",
          path: ["correctIndex"],
          message: "Pilih Benar atau Salah sebagai kunci",
        });
      }
    }
  });
export type QuestionInput = z.infer<typeof questionSchema>;

/** Opsi yang disimpan ke DB sesuai jenis soal (cocok dengan CHECK constraint). */
export function normalizeOptions(kind: QuestionKind, options: string[]): string[] {
  if (kind === "true_false") return [...TRUE_FALSE_OPTIONS];
  if (kind === "essay") return [];
  return options.map((o) => o.trim());
}
