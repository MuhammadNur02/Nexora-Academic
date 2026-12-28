import "server-only";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { type AssignmentStatus, submissionWindow } from "./rules";

export type AssignmentListItem = {
  id: string;
  title: string;
  dueAt: string;
  allowLate: boolean;
  courseCode: string;
  courseName: string;
  className: string;
  lecturer: string | null;
  /** Baris pertama instruksi (ringkas) untuk subjudul daftar. */
  summary: string;
  submittedAt: string | null;
  status: AssignmentStatus;
  score: number | null;
  maxScore: number;
  /** Masih bisa dikumpulkan sekarang (untuk penanda "terbuka" di daftar) */
  open: boolean;
};

/** Baris teks pertama instruksi markdown (lewati judul), tanpa penanda markdown. */
function firstParagraphLine(md: string): string {
  const line = md
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith("#"));
  return (line ?? "").replace(/^([>*-]|\d+\.)\s+/, "").replace(/[*_`]/g, "");
}

/** FR-TGS-01: tugas lintas kelas aktif mahasiswa (RLS: hanya kelas yang diikuti & tugas terbit). */
export async function getStudentAssignments(profile: CurrentProfile) {
  const supabase = await createClient();
  const nowMs = Date.now();

  const { data: period, error: pErr } = await supabase
    .from("academic_periods")
    .select("id, name")
    .eq("is_active", true)
    .maybeSingle();
  if (pErr) throw pErr;
  if (!period) return { period: null, items: [] as AssignmentListItem[], nowMs };

  const { data, error } = await supabase
    .from("assignments")
    .select(
      "id, title, instructions, due_at, allow_late, max_score, course_classes!inner(class_name, period_id, courses(code, name), lecturer:profiles!lecturer_id(full_name)), submissions(status, score, submitted_at)",
    )
    .eq("course_classes.period_id", period.id)
    .eq("is_published", true)
    .eq("submissions.student_id", profile.id)
    .order("due_at", { ascending: true });
  if (error) throw error;

  const items: AssignmentListItem[] = (data ?? []).map((a) => {
    const sub = a.submissions[0];
    const status: AssignmentStatus = sub?.status ?? "pending";
    return {
      id: a.id,
      title: a.title,
      dueAt: a.due_at,
      allowLate: a.allow_late,
      courseCode: a.course_classes.courses?.code ?? "",
      courseName: a.course_classes.courses?.name ?? "",
      className: a.course_classes.class_name,
      lecturer: a.course_classes.lecturer?.full_name ?? null,
      summary: firstParagraphLine(a.instructions),
      submittedAt: sub?.submitted_at ?? null,
      status,
      score: sub?.score ?? null,
      maxScore: a.max_score,
      open: submissionWindow({ dueAt: a.due_at, allowLate: a.allow_late }, status, nowMs).canSubmit,
    };
  });

  return { period, items, nowMs };
}

export type AssignmentDetail = NonNullable<Awaited<ReturnType<typeof getAssignmentDetail>>>;

/** FR-TGS-02 + submission milik sendiri. null bila tidak ada / tidak berhak (RLS). */
export async function getAssignmentDetail(profile: CurrentProfile, assignmentId: string) {
  const supabase = await createClient();
  const nowMs = Date.now();

  const [assignment, submission] = await Promise.all([
    supabase
      .from("assignments")
      .select(
        "id, title, instructions, due_at, allow_late, max_score, weight, allowed_extensions, max_file_mb, meeting_number, course_classes(class_name, courses(code, name), profiles!course_classes_lecturer_id_fkey(full_name))",
      )
      .eq("id", assignmentId)
      .eq("is_published", true)
      .maybeSingle(),
    supabase
      .from("submissions")
      .select(
        "id, file_name, file_size, mime_type, note, attempt, status, submitted_at, score, feedback, graded_at",
      )
      .eq("assignment_id", assignmentId)
      .eq("student_id", profile.id)
      .maybeSingle(),
  ]);
  if (assignment.error) throw assignment.error;
  if (submission.error) throw submission.error;
  const a = assignment.data;
  if (!a) return null;

  const status: AssignmentStatus = submission.data?.status ?? "pending";
  return {
    id: a.id,
    title: a.title,
    instructions: a.instructions,
    dueAt: a.due_at,
    allowLate: a.allow_late,
    maxScore: a.max_score,
    weight: a.weight,
    allowedExtensions: a.allowed_extensions,
    maxFileMb: a.max_file_mb,
    meetingNumber: a.meeting_number,
    courseCode: a.course_classes?.courses?.code ?? "",
    courseName: a.course_classes?.courses?.name ?? "",
    className: a.course_classes?.class_name ?? "",
    lecturerName: a.course_classes?.profiles?.full_name ?? null,
    status,
    submission: submission.data,
    window: submissionWindow({ dueAt: a.due_at, allowLate: a.allow_late }, status, nowMs),
    nowMs,
  };
}
