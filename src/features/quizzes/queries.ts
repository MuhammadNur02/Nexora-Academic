import "server-only";

import { z } from "zod";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import {
  type AttemptStatus,
  type QuestionKind,
  type QuizKind,
  studentQuizState,
  type StudentQuizState,
} from "./rules";

// ---------------------------------------------------------------- mahasiswa
export type StudentQuizItem = {
  id: string;
  kind: QuizKind;
  title: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  courseCode: string;
  courseName: string;
  className: string;
  classId: string;
  state: StudentQuizState;
};

async function activePeriod(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data, error } = await supabase
    .from("academic_periods")
    .select("id, name")
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Kuis & ujian terbit dari kelas yang diikuti semester aktif (RLS: hanya kelas sendiri & terbit). */
export async function getStudentQuizzes(classId?: string) {
  const supabase = await createClient();
  const nowMs = Date.now();
  const period = await activePeriod(supabase);
  if (!period) return { period: null, items: [] as StudentQuizItem[], nowMs };

  let query = supabase
    .from("quizzes")
    .select(
      "id, kind, title, opens_at, closes_at, duration_minutes, class_id, course_classes!inner(class_name, period_id, courses(code, name))",
    )
    .eq("course_classes.period_id", period.id)
    .eq("is_published", true)
    .order("opens_at", { ascending: true });
  if (classId) query = query.eq("class_id", classId);

  const [{ data, error }, statuses] = await Promise.all([query, supabase.rpc("my_quiz_statuses")]);
  if (error) throw error;
  if (statuses.error) throw statuses.error;
  const byQuiz = new Map(statuses.data.map((s) => [s.quiz_id, s]));

  const items: StudentQuizItem[] = (data ?? []).map((q) => {
    const s = byQuiz.get(q.id);
    return {
      id: q.id,
      kind: q.kind,
      title: q.title,
      opensAt: q.opens_at,
      closesAt: q.closes_at,
      durationMinutes: q.duration_minutes,
      classId: q.class_id,
      courseCode: q.course_classes.courses?.code ?? "",
      courseName: q.course_classes.courses?.name ?? "",
      className: q.course_classes.class_name,
      state: studentQuizState(
        { opensAt: q.opens_at, closesAt: q.closes_at },
        s ? { status: s.status, deadlineAt: s.deadline_at } : null,
        nowMs,
      ),
    };
  });
  return { period, items, nowMs };
}

const attemptPayload = z.object({
  attempt: z
    .object({
      id: z.uuid(),
      status: z.enum(["in_progress", "submitted"]),
      started_at: z.string(),
      deadline_at: z.string(),
      submitted_at: z.string().nullable(),
      score: z.number().nullable(),
      max_score: z.number().nullable(),
      needs_grading: z.boolean(),
    })
    .nullable(),
  questions: z
    .array(
      z.object({
        id: z.uuid(),
        kind: z.enum(["mcq", "true_false", "essay"]),
        prompt: z.string(),
        options: z.array(z.string()),
        points: z.number(),
      }),
    )
    .optional()
    .default([]),
  answers: z
    .array(z.object({ question_id: z.uuid(), choice: z.number().nullable(), essay: z.string().nullable() }))
    .optional()
    .default([]),
});

export type RunnerQuestion = {
  id: string;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  points: number;
};
export type StudentQuizDetail = NonNullable<Awaited<ReturnType<typeof getStudentQuiz>>>;

/** Detail kuis + pengerjaan milik sendiri. Pengerjaan yang waktunya habis dikumpulkan saat dibuka. */
export async function getStudentQuiz(profile: CurrentProfile, quizId: string) {
  const supabase = await createClient();
  const { data: q, error } = await supabase
    .from("quizzes")
    .select(
      "id, kind, title, description, opens_at, closes_at, duration_minutes, show_score, class_id, course_classes(class_name, courses(code, name))",
    )
    .eq("id", quizId)
    .maybeSingle();
  if (error) throw error;
  if (!q) return null;

  const load = async () => {
    const { data, error: rpcError } = await supabase.rpc("get_my_quiz_attempt", { p_quiz_id: quizId });
    if (rpcError) throw rpcError;
    return attemptPayload.parse(data ?? { attempt: null });
  };

  let payload = await load();
  const nowMs = Date.now();
  if (payload.attempt?.status === "in_progress" && nowMs > Date.parse(payload.attempt.deadline_at)) {
    const { error: submitError } = await supabase.rpc("submit_quiz_attempt", {
      p_attempt_id: payload.attempt.id,
    });
    if (submitError) throw submitError;
    payload = await load();
  }
  let focusLost = 0;
  if (payload.attempt) {
    const { data: fl } = await supabase
      .from("quiz_attempts")
      .select("focus_lost")
      .eq("id", payload.attempt.id)
      .maybeSingle();
    focusLost = fl?.focus_lost ?? 0;
  }

  return {
    id: q.id,
    kind: q.kind,
    title: q.title,
    description: q.description,
    opensAt: q.opens_at,
    closesAt: q.closes_at,
    durationMinutes: q.duration_minutes,
    showScore: q.show_score,
    classId: q.class_id,
    courseCode: q.course_classes?.courses?.code ?? "",
    courseName: q.course_classes?.courses?.name ?? "",
    className: q.course_classes?.class_name ?? "",
    studentName: profile.full_name,
    studentNim: profile.nim,
    attempt: payload.attempt,
    focusLost,
    questions: payload.questions as RunnerQuestion[],
    answers: payload.answers,
    nowMs,
  };
}

// ---------------------------------------------------------------- dosen
export type LecturerQuizItem = {
  id: string;
  kind: QuizKind;
  title: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  isPublished: boolean;
  questionCount: number;
  objectiveCount: number;
  essayCount: number;
  totalPoints: number;
  submitted: number;
  /** Rata-rata nilai (skala 100) dari percobaan terkumpul yang sudah dinilai penuh; null bila belum ada. */
  average: number | null;
  inProgress: number;
  needsGrading: number;
};

function averageScore(
  attempts: { status: string; needs_grading: boolean; score: number | null; max_score: number | null }[],
) {
  const done = attempts.filter(
    (a) =>
      a.status === "submitted" &&
      !a.needs_grading &&
      a.score !== null &&
      a.max_score !== null &&
      Number(a.max_score) > 0,
  );
  if (done.length === 0) return null;
  return done.reduce((s, a) => s + (Number(a.score) / Number(a.max_score)) * 100, 0) / done.length;
}

export async function getClassQuizzes(
  classId: string,
): Promise<{ items: LecturerQuizItem[]; students: number; nowMs: number }> {
  const supabase = await createClient();
  const [{ data, error }, enr] = await Promise.all([
    supabase
      .from("quizzes")
      .select(
        "id, kind, title, opens_at, closes_at, duration_minutes, is_published, quiz_questions(points, kind), quiz_attempts(status, needs_grading, score, max_score)",
      )
      .eq("class_id", classId)
      .order("opens_at", { ascending: false }),
    supabase
      .from("enrollments")
      .select("student_id", { count: "exact", head: true })
      .eq("class_id", classId)
      .eq("status", "active"),
  ]);
  if (error) throw error;
  if (enr.error) throw enr.error;
  const items = (data ?? []).map((q) => ({
    id: q.id,
    kind: q.kind,
    title: q.title,
    opensAt: q.opens_at,
    closesAt: q.closes_at,
    durationMinutes: q.duration_minutes,
    isPublished: q.is_published,
    questionCount: q.quiz_questions.length,
    objectiveCount: q.quiz_questions.filter((x) => x.kind !== "essay").length,
    essayCount: q.quiz_questions.filter((x) => x.kind === "essay").length,
    totalPoints: q.quiz_questions.reduce((s, x) => s + Number(x.points), 0),
    submitted: q.quiz_attempts.filter((a) => a.status === "submitted").length,
    inProgress: q.quiz_attempts.filter((a) => a.status === "in_progress").length,
    needsGrading: q.quiz_attempts.filter((a) => a.needs_grading).length,
    average: averageScore(q.quiz_attempts),
  }));
  return { items, students: enr.count ?? 0, nowMs: Date.now() };
}

export type EditorQuestion = {
  id: string;
  position: number;
  kind: QuestionKind;
  prompt: string;
  options: string[];
  points: number;
  correctIndex: number | null;
};

/** Kuis + soal + kunci (RLS: hanya dosen pengampu). null bila bukan kelasnya. */
export async function getQuizEditor(classId: string, quizId: string) {
  const supabase = await createClient();
  const { data: q, error } = await supabase
    .from("quizzes")
    .select(
      "id, class_id, kind, title, description, opens_at, closes_at, duration_minutes, shuffle_questions, show_score, is_published, quiz_questions(id, position, kind, prompt, options, points, quiz_answer_keys(correct_index))",
    )
    .eq("id", quizId)
    .eq("class_id", classId)
    .maybeSingle();
  if (error) throw error;
  if (!q) return null;
  const { count, error: cErr } = await supabase
    .from("quiz_attempts")
    .select("id", { count: "exact", head: true })
    .eq("quiz_id", quizId);
  if (cErr) throw cErr;

  const questions: EditorQuestion[] = [...q.quiz_questions]
    .sort((a, b) => a.position - b.position)
    .map((x) => ({
      id: x.id,
      position: x.position,
      kind: x.kind,
      prompt: x.prompt,
      options: x.options,
      points: Number(x.points),
      correctIndex: x.quiz_answer_keys?.correct_index ?? null,
    }));

  return {
    quiz: {
      id: q.id,
      classId: q.class_id,
      kind: q.kind,
      title: q.title,
      description: q.description,
      opensAt: q.opens_at,
      closesAt: q.closes_at,
      durationMinutes: q.duration_minutes,
      shuffleQuestions: q.shuffle_questions,
      showScore: q.show_score,
      isPublished: q.is_published,
    },
    questions,
    attemptCount: count ?? 0,
  };
}

export type ResultRow = {
  studentId: string;
  name: string;
  nim: string | null;
  attemptId: string | null;
  status: AttemptStatus | null;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  needsGrading: boolean;
  /** Berapa kali mahasiswa meninggalkan tab/jendela kuis saat mengerjakan. */
  focusLost: number;
};

export type EssayToGrade = {
  attemptId: string;
  questionId: string;
  studentName: string;
  prompt: string;
  points: number;
  essay: string;
  awarded: number | null;
  feedback: string | null;
};

/** Hasil kuis: roster kelas + pengerjaan + esai. Pengerjaan kedaluwarsa difinalisasi lebih dulu. */
export async function getQuizResults(classId: string, quizId: string) {
  const supabase = await createClient();
  const { error: finErr } = await supabase.rpc("finalize_expired_quiz_attempts", { p_quiz_id: quizId });
  if (finErr) throw finErr;

  const [roster, attempts, essays] = await Promise.all([
    supabase
      .from("enrollments")
      .select("student_id, profiles!enrollments_student_id_fkey(full_name, nim)")
      .eq("class_id", classId)
      .eq("status", "active"),
    supabase
      .from("quiz_attempts")
      .select("id, student_id, status, submitted_at, score, max_score, needs_grading, focus_lost")
      .eq("quiz_id", quizId),
    supabase
      .from("quiz_answers")
      .select(
        "attempt_id, question_id, essay, points_awarded, feedback, quiz_questions!inner(prompt, points, kind, position, quiz_id), quiz_attempts!inner(student_id, status)",
      )
      .eq("quiz_questions.quiz_id", quizId)
      .eq("quiz_questions.kind", "essay")
      .eq("quiz_attempts.status", "submitted"),
  ]);
  if (roster.error) throw roster.error;
  if (attempts.error) throw attempts.error;
  if (essays.error) throw essays.error;

  const names = new Map(
    (roster.data ?? []).map((r) => [
      r.student_id,
      { name: r.profiles?.full_name ?? "", nim: r.profiles?.nim ?? null },
    ]),
  );
  const byStudent = new Map((attempts.data ?? []).map((a) => [a.student_id, a]));

  const rows: ResultRow[] = [...names.entries()]
    .map(([studentId, p]) => {
      const a = byStudent.get(studentId);
      return {
        studentId,
        name: p.name,
        nim: p.nim,
        attemptId: a?.id ?? null,
        status: a?.status ?? null,
        submittedAt: a?.submitted_at ?? null,
        score: a?.score === null || a?.score === undefined ? null : Number(a.score),
        maxScore: a?.max_score === null || a?.max_score === undefined ? null : Number(a.max_score),
        needsGrading: a?.needs_grading ?? false,
        focusLost: a?.focus_lost ?? 0,
      };
    })
    .sort((x, y) => x.name.localeCompare(y.name, "id"));

  const essayRows: EssayToGrade[] = (essays.data ?? [])
    .filter((e) => e.essay?.trim())
    .map((e) => ({
      attemptId: e.attempt_id,
      questionId: e.question_id,
      studentName: names.get(e.quiz_attempts.student_id)?.name ?? "",
      prompt: e.quiz_questions.prompt,
      points: Number(e.quiz_questions.points),
      essay: e.essay ?? "",
      awarded: e.points_awarded === null ? null : Number(e.points_awarded),
      feedback: e.feedback,
    }))
    .sort(
      (a, b) =>
        Number(a.awarded !== null) - Number(b.awarded !== null) ||
        a.studentName.localeCompare(b.studentName, "id"),
    );

  return { rows, essays: essayRows };
}
