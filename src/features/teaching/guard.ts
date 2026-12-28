import "server-only";

import { UserFacingError } from "@/lib/errors";
import type { ServerSupabase } from "@/lib/supabase/server";

/** Pesan jelas bila bukan pengampu (RLS tetap lapis penentu). */
export async function assertLecturer(supabase: ServerSupabase, classId: string, userId: string) {
  const { data, error } = await supabase
    .from("course_classes")
    .select("id")
    .eq("id", classId)
    .eq("lecturer_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new UserFacingError("Anda bukan pengampu kelas ini");
}

/** Tugas milik kelas yang diampu → class_id + max_score. */
export async function assertAssignmentLecturer(
  supabase: ServerSupabase,
  assignmentId: string,
  userId: string,
) {
  const { data, error } = await supabase
    .from("assignments")
    .select("id, class_id, max_score, title, course_classes!inner(lecturer_id)")
    .eq("id", assignmentId)
    .eq("course_classes.lecturer_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new UserFacingError("Tugas tidak ditemukan atau bukan kelas Anda");
  return { classId: data.class_id, maxScore: Number(data.max_score), title: data.title };
}
