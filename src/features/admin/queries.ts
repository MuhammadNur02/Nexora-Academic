import "server-only";

import { parseSyllabus } from "@/lib/syllabus";
import { createClient } from "@/lib/supabase/server";

/** Semua query admin memakai sesi admin → RLS (is_admin) tetap berlaku. */

export async function getPeriods() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("academic_periods")
    .select(
      "id, code, academic_year, semester, name, start_date, end_date, krs_open_at, krs_close_at, is_active, course_classes(count)",
    )
    .order("code", { ascending: false });
  if (error) throw error;
  return data.map((p) => ({ ...p, classes: p.course_classes[0]?.count ?? 0 }));
}
export type AdminPeriod = Awaited<ReturnType<typeof getPeriods>>[number];

export async function getFacultiesWithPrograms() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("faculties")
    .select("id, code, name, study_programs(id, code, name, degree, total_credits)")
    .order("code");
  if (error) throw error;
  return data.map((f) => ({
    ...f,
    study_programs: [...f.study_programs].sort((a, b) => a.code.localeCompare(b.code)),
  }));
}
export type AdminFaculty = Awaited<ReturnType<typeof getFacultiesWithPrograms>>[number];

export async function getProgramOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("study_programs")
    .select("id, code, name, degree")
    .order("code");
  if (error) throw error;
  return data;
}
export type ProgramOption = Awaited<ReturnType<typeof getProgramOptions>>[number];

export async function getCourses(programId: string | null) {
  const supabase = await createClient();
  let q = supabase
    .from("courses")
    .select(
      "id, study_program_id, code, name, credits, recommended_semester, description, syllabus, study_programs(code)",
    )
    .order("code");
  if (programId) q = q.eq("study_program_id", programId);
  const { data, error } = await q;
  if (error) throw error;
  return data.map((c) => ({ ...c, syllabus: parseSyllabus(c.syllabus) }));
}
export type AdminCourse = Awaited<ReturnType<typeof getCourses>>[number];

export async function getLecturerOptions() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, nidn, email")
    .eq("role", "dosen")
    .order("full_name");
  if (error) throw error;
  return data;
}
export type LecturerOption = Awaited<ReturnType<typeof getLecturerOptions>>[number];

export async function getClassOfferings(periodId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_classes")
    .select(
      "id, course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room, capacity, courses(code, name, credits), lecturer:profiles!lecturer_id(full_name), enrollments(count)",
    )
    .eq("period_id", periodId)
    .eq("enrollments.status", "active")
    .order("day")
    .order("start_time");
  if (error) throw error;
  return data.map((c) => ({ ...c, students: c.enrollments[0]?.count ?? 0 }));
}
export type AdminClass = Awaited<ReturnType<typeof getClassOfferings>>[number];

export type UserFilter = { role: "semua" | "mahasiswa" | "dosen" | "admin"; q: string };

export async function getUsers({ role, q }: UserFilter) {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select(
      "id, role, full_name, email, nim, nidn, entry_year, current_semester, study_program_id, advisor_id, study_programs(code), profile_private(nik, religion, gender, birth_place, birth_date), created_at",
    )
    .order("role")
    .order("full_name")
    .limit(200);
  if (role !== "semua") query = query.eq("role", role);
  const term = q.trim().replace(/[%,()]/g, "");
  if (term)
    query = query.or(
      `full_name.ilike.%${term}%,email.ilike.%${term}%,nim.ilike.%${term}%,nidn.ilike.%${term}%`,
    );
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
export type AdminUser = Awaited<ReturnType<typeof getUsers>>[number];

export async function getCampusAnnouncements() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, audience, is_pinned, published_at, updated_at")
    .is("class_id", null)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });
  if (error) throw error;
  return data;
}
export type CampusAnnouncement = Awaited<ReturnType<typeof getCampusAnnouncements>>[number];

export const KRS_MONITOR_FILTERS = ["semua", "submitted", "rejected", "approved", "draft", "belum"] as const;
export type KrsMonitorFilter = (typeof KRS_MONITOR_FILTERS)[number];

/**
 * Pemantauan KRS periode aktif untuk BAAK: seluruh mahasiswa (termasuk yang belum mengisi),
 * status KRS, SKS, dosen PA. RLS admin_read pada krs & profiles.
 */
export async function getKrsMonitor() {
  const supabase = await createClient();
  const { data: period, error: pErr } = await supabase
    .from("academic_periods")
    .select("id, name, krs_open_at, krs_close_at")
    .eq("is_active", true)
    .maybeSingle();
  if (pErr) throw pErr;

  const [students, krs, lecturers] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, nim, entry_year, current_semester, advisor_id, study_programs(code, name)")
      .eq("role", "mahasiswa")
      .order("full_name"),
    period
      ? supabase
          .from("krs")
          .select("id, student_id, status, total_credits, submitted_at, reviewed_at")
          .eq("period_id", period.id)
      : Promise.resolve({ data: [], error: null }),
    supabase.from("profiles").select("id, full_name").eq("role", "dosen"),
  ]);
  if (students.error) throw students.error;
  if (krs.error) throw krs.error;
  if (lecturers.error) throw lecturers.error;

  const krsOf = new Map(krs.data.map((k) => [k.student_id, k]));
  const lecturerName = new Map(lecturers.data.map((l) => [l.id, l.full_name]));
  const rows = students.data.map((s) => {
    const k = krsOf.get(s.id);
    return {
      studentId: s.id,
      name: s.full_name,
      nim: s.nim,
      entryYear: s.entry_year,
      semester: s.current_semester,
      program: s.study_programs?.code ?? null,
      advisor: s.advisor_id ? (lecturerName.get(s.advisor_id) ?? null) : null,
      status: (k?.status ?? "belum") as Exclude<KrsMonitorFilter, "semua">,
      credits: k?.total_credits ?? 0,
      submittedAt: k?.submitted_at ?? null,
      reviewedAt: k?.reviewed_at ?? null,
    };
  });
  const counts = Object.fromEntries(
    KRS_MONITOR_FILTERS.map((f) => [
      f,
      f === "semua" ? rows.length : rows.filter((r) => r.status === f).length,
    ]),
  ) as Record<KrsMonitorFilter, number>;
  return { period, rows, counts };
}

export type KrsMonitorRow = Awaited<ReturnType<typeof getKrsMonitor>>["rows"][number];
