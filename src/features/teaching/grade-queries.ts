import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Gradebook kelas: satu baris per peserta aktif (baris grades dibuat otomatis saat enrollment). */
export async function getGradebook(classId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select(
      "id, student:profiles!student_id(full_name, nim), grades(id, assignment_score, assignment_override, mid_score, final_score, attendance_score, total_score, letter, grade_point, is_finalized, finalized_at)",
    )
    .eq("class_id", classId)
    .eq("status", "active");
  if (error) throw error;
  const num = (v: number | string | null) => (v === null ? null : Number(v));
  return data
    .flatMap((e) => {
      const g = e.grades;
      if (!g) return [];
      return [
        {
          gradeId: g.id,
          name: e.student?.full_name ?? "",
          nim: e.student?.nim ?? "",
          assignment: num(g.assignment_score),
          override: g.assignment_override,
          mid: num(g.mid_score),
          final: num(g.final_score),
          attendance: num(g.attendance_score),
          total: num(g.total_score),
          letter: g.letter,
          isFinalized: g.is_finalized,
        },
      ];
    })
    .sort((a, b) => a.nim.localeCompare(b.nim));
}
export type GradebookRow = Awaited<ReturnType<typeof getGradebook>>[number];
