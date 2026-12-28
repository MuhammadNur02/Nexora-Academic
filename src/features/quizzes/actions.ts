"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { assertLecturer } from "@/features/teaching/guard";
import { fromWibInput } from "@/features/teaching/assignment-rules";
import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";
import type { ServerSupabase } from "@/lib/supabase/server";

import { gradeColumnForKind, normalizeOptions, questionSchema, quizFormSchema, toHundred } from "./rules";

async function quizOfLecturer(supabase: ServerSupabase, quizId: string, userId: string) {
  const { data, error } = await supabase
    .from("quizzes")
    .select("id, class_id, kind, course_classes!inner(lecturer_id)")
    .eq("id", quizId)
    .eq("course_classes.lecturer_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new UserFacingError("Kuis tidak ditemukan atau bukan kelas Anda");
  return { classId: data.class_id, kind: data.kind };
}

function toRow(input: z.infer<typeof quizFormSchema>) {
  const opens = fromWibInput(input.opensAt);
  const closes = fromWibInput(input.closesAt);
  if (!opens || !closes) throw new UserFacingError("Tanggal tidak valid");
  return {
    kind: input.kind,
    title: input.title,
    description: input.description,
    opens_at: opens,
    closes_at: closes,
    duration_minutes: input.durationMinutes,
    shuffle_questions: input.shuffleQuestions,
    show_score: input.showScore,
  };
}

// ---------------------------------------------------------------- dosen: kuis
export const createQuizAction = createAction({
  schema: quizFormSchema,
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await assertLecturer(supabase, input.classId, userId);
    const { data, error } = await supabase
      .from("quizzes")
      .insert({ ...toRow(input), class_id: input.classId, created_by: userId })
      .select("id")
      .single();
    if (error) throw error;
    refresh();
    return { id: data.id };
  },
});

export const updateQuizAction = createAction({
  schema: quizFormSchema.safeExtend({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    const q = await quizOfLecturer(supabase, input.id, userId);
    if (q.classId !== input.classId) throw new UserFacingError("Kuis bukan milik kelas ini");
    const { count, error: cErr } = await supabase
      .from("quiz_attempts")
      .select("id", { count: "exact", head: true })
      .eq("quiz_id", input.id);
    if (cErr) throw cErr;
    const row = toRow(input);
    // Sudah dikerjakan: kolom yang dikunci trigger tidak dikirim (input menit tidak memuat detik).
    const patch = count
      ? {
          title: row.title,
          description: row.description,
          closes_at: row.closes_at,
          show_score: row.show_score,
        }
      : row;
    const { error } = await supabase.from("quizzes").update(patch).eq("id", input.id);
    if (error) throw error;
    refresh();
    return { id: input.id };
  },
});

export const setQuizPublishedAction = createAction({
  schema: z.object({ id: z.uuid(), published: z.boolean() }),
  roles: ["dosen"],
  handler: async ({ id, published }, { supabase, userId }) => {
    await quizOfLecturer(supabase, id, userId);
    if (published) {
      const { count, error } = await supabase
        .from("quiz_questions")
        .select("id", { count: "exact", head: true })
        .eq("quiz_id", id);
      if (error) throw error;
      if (!count) throw new UserFacingError("Tambahkan minimal satu soal sebelum menerbitkan");
    }
    const { error } = await supabase.from("quizzes").update({ is_published: published }).eq("id", id);
    if (error) throw error;
    refresh();
  },
});

export const deleteQuizAction = createAction({
  schema: z.object({ id: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ id }, { supabase, userId }) => {
    const q = await quizOfLecturer(supabase, id, userId);
    const { data, error } = await supabase.from("quizzes").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Kuis yang sudah dikerjakan mahasiswa tidak dapat dihapus");
    refresh();
    return { classId: q.classId };
  },
});

// ---------------------------------------------------------------- dosen: soal
export const saveQuestionAction = createAction({
  schema: questionSchema,
  roles: ["dosen"],
  handler: async (input, { supabase, userId }) => {
    await quizOfLecturer(supabase, input.quizId, userId);
    const row = {
      kind: input.kind,
      prompt: input.prompt,
      points: input.points,
      options: normalizeOptions(input.kind, input.options),
    };

    let id = input.id;
    if (id) {
      const { data, error } = await supabase
        .from("quiz_questions")
        .update(row)
        .eq("id", id)
        .eq("quiz_id", input.quizId)
        .select("id");
      if (error) throw error;
      if (!data.length) throw new UserFacingError("Soal terkunci karena kuis sudah dikerjakan");
    } else {
      const { data: last, error: lErr } = await supabase
        .from("quiz_questions")
        .select("position")
        .eq("quiz_id", input.quizId)
        .order("position", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (lErr) throw lErr;
      const { data, error } = await supabase
        .from("quiz_questions")
        .insert({ ...row, quiz_id: input.quizId, position: (last?.position ?? 0) + 1 })
        .select("id")
        .single();
      if (error) throw error;
      id = data.id;
    }

    if (input.kind === "essay") {
      const { error } = await supabase.from("quiz_answer_keys").delete().eq("question_id", id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("quiz_answer_keys")
        .upsert({ question_id: id, correct_index: input.correctIndex ?? 0 });
      if (error) throw error;
    }
    refresh();
    return { id };
  },
});

export const deleteQuestionAction = createAction({
  schema: z.object({ quizId: z.uuid(), id: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ quizId, id }, { supabase, userId }) => {
    await quizOfLecturer(supabase, quizId, userId);
    const { data, error } = await supabase
      .from("quiz_questions")
      .delete()
      .eq("id", id)
      .eq("quiz_id", quizId)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Soal terkunci karena kuis sudah dikerjakan");
    refresh();
  },
});

/** Tukar posisi dengan soal di atas/bawahnya. */
export const moveQuestionAction = createAction({
  schema: z.object({ quizId: z.uuid(), id: z.uuid(), direction: z.enum(["up", "down"]) }),
  roles: ["dosen"],
  handler: async ({ quizId, id, direction }, { supabase, userId }) => {
    await quizOfLecturer(supabase, quizId, userId);
    const { data, error } = await supabase
      .from("quiz_questions")
      .select("id, position")
      .eq("quiz_id", quizId)
      .order("position");
    if (error) throw error;
    const i = data.findIndex((q) => q.id === id);
    const j = direction === "up" ? i - 1 : i + 1;
    const a = data[i];
    const b = data[j];
    if (!a || !b) return;
    for (const [qid, pos] of [
      [a.id, b.position],
      [b.id, a.position],
    ] as const) {
      const { data: updated, error: uErr } = await supabase
        .from("quiz_questions")
        .update({ position: pos })
        .eq("id", qid)
        .select("id");
      if (uErr) throw uErr;
      if (!updated.length) throw new UserFacingError("Soal terkunci karena kuis sudah dikerjakan");
    }
    refresh();
  },
});

// ---------------------------------------------------------------- dosen: penilaian
export const gradeEssayAction = createAction({
  schema: z.object({
    attemptId: z.uuid(),
    questionId: z.uuid(),
    points: z.coerce.number().min(0, { error: "Nilai tidak boleh negatif" }),
    feedback: z.string().trim().max(2000).optional(),
  }),
  roles: ["dosen"],
  handler: async (input, { supabase }) => {
    const { error } = await supabase.rpc("grade_quiz_essay", {
      p_attempt_id: input.attemptId,
      p_question_id: input.questionId,
      p_points: input.points,
      p_feedback: input.feedback ?? "",
    });
    if (error) throw error;
    refresh();
  },
});

/** UTS/UAS → komponen nilai di gradebook (skala 0–100). Nilai yang sudah final dilewati. */
export const pushQuizToGradesAction = createAction({
  schema: z.object({ quizId: z.uuid() }),
  roles: ["dosen"],
  handler: async ({ quizId }, { supabase, userId }) => {
    const q = await quizOfLecturer(supabase, quizId, userId);
    const column = gradeColumnForKind[q.kind];
    if (!column) throw new UserFacingError("Hanya UTS atau UAS yang dapat dikirim ke nilai");

    const [{ data: attempts, error: aErr }, { data: grades, error: gErr }] = await Promise.all([
      supabase
        .from("quiz_attempts")
        .select("student_id, score, max_score, needs_grading, status")
        .eq("quiz_id", quizId),
      supabase
        .from("grades")
        .select("id, is_finalized, enrollments!inner(student_id, class_id)")
        .eq("enrollments.class_id", q.classId),
    ]);
    if (aErr) throw aErr;
    if (gErr) throw gErr;

    const pending = attempts.filter((a) => a.status === "submitted" && a.needs_grading).length;
    if (pending) throw new UserFacingError(`Masih ada ${pending} pengerjaan dengan esai yang belum dinilai`);

    const gradeByStudent = new Map(grades.map((g) => [g.enrollments.student_id, g]));
    let updated = 0;
    let skipped = 0;
    for (const a of attempts) {
      const g = gradeByStudent.get(a.student_id);
      if (a.status !== "submitted" || a.score === null || a.max_score === null || !g) continue;
      if (g.is_finalized) {
        skipped++;
        continue;
      }
      const value = toHundred(Number(a.score), Number(a.max_score));
      const { error } = await supabase
        .from("grades")
        .update(column === "mid_score" ? { mid_score: value } : { final_score: value })
        .eq("id", g.id);
      if (error) throw error;
      updated++;
    }
    refresh();
    return { updated, skipped };
  },
});

// ---------------------------------------------------------------- mahasiswa
export const startQuizAttemptAction = createAction({
  schema: z.object({ quizId: z.uuid() }),
  roles: ["mahasiswa"],
  handler: async ({ quizId }, { supabase }) => {
    const { data, error } = await supabase.rpc("start_quiz_attempt", { p_quiz_id: quizId });
    if (error) throw error;
    refresh();
    return { attemptId: data };
  },
});

export const saveQuizAnswerAction = createAction({
  schema: z.object({
    attemptId: z.uuid(),
    questionId: z.uuid(),
    choice: z.number().int().min(0).max(5).nullable(),
    essay: z.string().max(10_000).nullable(),
  }),
  roles: ["mahasiswa"],
  handler: async (input, { supabase }) => {
    const { data, error } = await supabase.rpc("save_quiz_answer", {
      p_attempt_id: input.attemptId,
      p_question_id: input.questionId,
      ...(input.choice === null ? {} : { p_choice: input.choice }),
      ...(input.essay === null ? {} : { p_essay: input.essay }),
    });
    if (error) throw error;
    return { savedAt: data };
  },
});

/** Catat mahasiswa meninggalkan tab kuis (RPC hanya menambah pada pengerjaan miliknya yang masih berjalan). */
export const recordQuizFocusLostAction = createAction({
  schema: z.object({ attemptId: z.uuid() }),
  roles: ["mahasiswa"],
  handler: async ({ attemptId }, { supabase }) => {
    const { error } = await supabase.rpc("record_quiz_focus_lost", { p_attempt_id: attemptId });
    if (error) throw error;
    return null;
  },
});

export const submitQuizAttemptAction = createAction({
  schema: z.object({ attemptId: z.uuid() }),
  roles: ["mahasiswa"],
  handler: async ({ attemptId }, { supabase }) => {
    const { error } = await supabase.rpc("submit_quiz_attempt", { p_attempt_id: attemptId });
    if (error) throw error;
    refresh();
  },
});
