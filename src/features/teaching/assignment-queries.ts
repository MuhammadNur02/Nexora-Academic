import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

import { reviewStatus, type ReviewStatus } from "./assignment-rules";

/** Daftar tugas kelas + ringkasan pengumpulan (FR-TGS dosen). */
export async function getClassAssignments(classId: string) {
  const supabase = await createClient();
  const [asg, enr] = await Promise.all([
    supabase
      .from("assignments")
      .select("id, title, due_at, meeting_number, max_score, is_published, allow_late, submissions(status)")
      .eq("class_id", classId)
      .order("due_at", { ascending: false }),
    supabase
      .from("enrollments")
      .select("id", { count: "exact", head: true })
      .eq("class_id", classId)
      .eq("status", "active"),
  ]);
  if (asg.error) throw asg.error;
  if (enr.error) throw enr.error;
  const students = enr.count ?? 0;
  const nowMs = Date.now();
  return asg.data.map((a) => ({
    id: a.id,
    title: a.title,
    dueAt: a.due_at,
    meeting: a.meeting_number,
    maxScore: Number(a.max_score),
    isPublished: a.is_published,
    closed: new Date(a.due_at).getTime() < nowMs,
    students,
    submitted: a.submissions.length,
    graded: a.submissions.filter((s) => s.status === "graded").length,
  }));
}
export type LecturerAssignmentItem = Awaited<ReturnType<typeof getClassAssignments>>[number];

/** Tugas lengkap untuk form ubah — notFound bila bukan kelas sang dosen. */
export const getLecturerAssignment = cache(async (assignmentId: string, classId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select(
      "id, class_id, title, instructions, due_at, meeting_number, max_score, weight, allowed_extensions, max_file_mb, allow_late, is_published, created_at",
    )
    .eq("id", assignmentId)
    .eq("class_id", classId)
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return data;
});
export type LecturerAssignment = Awaited<ReturnType<typeof getLecturerAssignment>>;

/** Seluruh peserta aktif + pengumpulannya (yang belum mengumpulkan tetap tampil). */
export async function getAssignmentReview(assignmentId: string, classId: string) {
  const supabase = await createClient();
  const [enr, subs] = await Promise.all([
    supabase
      .from("enrollments")
      .select("student_id, student:profiles!student_id(full_name, nim)")
      .eq("class_id", classId)
      .eq("status", "active"),
    supabase
      .from("submissions")
      .select(
        "id, student_id, file_name, file_size, mime_type, note, attempt, status, submitted_at, score, feedback, graded_at",
      )
      .eq("assignment_id", assignmentId),
  ]);
  if (enr.error) throw enr.error;
  if (subs.error) throw subs.error;
  const byStudent = new Map(subs.data.map((s) => [s.student_id, s]));
  return enr.data
    .map((e) => {
      const s = byStudent.get(e.student_id) ?? null;
      return {
        studentId: e.student_id,
        name: e.student?.full_name ?? "",
        nim: e.student?.nim ?? "",
        status: reviewStatus(s) satisfies ReviewStatus,
        submission: s && {
          id: s.id,
          fileName: s.file_name,
          fileSize: s.file_size,
          mimeType: s.mime_type,
          note: s.note,
          attempt: s.attempt,
          submittedAt: s.submitted_at,
          score: s.score === null ? null : Number(s.score),
          feedback: s.feedback,
          gradedAt: s.graded_at,
        },
      };
    })
    .sort((a, b) => a.nim.localeCompare(b.nim));
}
export type ReviewRow = Awaited<ReturnType<typeof getAssignmentReview>>[number];
