import "server-only";

import { notFound } from "next/navigation";
import { cache } from "react";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const MEETINGS = 16;

/** Kelas yang diampu dosen pada periode aktif (+ jumlah peserta aktif). */
export async function getLecturerClasses(profile: CurrentProfile) {
  const supabase = await createClient();
  const { data: period, error: pErr } = await supabase
    .from("academic_periods")
    .select("id, name")
    .eq("is_active", true)
    .maybeSingle();
  if (pErr) throw pErr;
  if (!period) return { period: null, classes: [] };

  const { data, error } = await supabase
    .from("course_classes")
    .select(
      "id, class_name, day, start_time, end_time, room, capacity, courses(code, name, credits), enrollments(count), attendance_sessions(count)",
    )
    .eq("lecturer_id", profile.id)
    .eq("period_id", period.id)
    .eq("enrollments.status", "active")
    .order("day")
    .order("start_time");
  if (error) throw error;
  return {
    period,
    classes: data.map((c) => ({
      id: c.id,
      className: c.class_name,
      day: c.day,
      startTime: c.start_time,
      endTime: c.end_time,
      room: c.room,
      capacity: c.capacity,
      course: c.courses,
      students: c.enrollments[0]?.count ?? 0,
      sessions: c.attendance_sessions[0]?.count ?? 0,
    })),
  };
}

/**
 * Kelas milik dosen yang login — guard halaman /dosen/kelas/[classId]/**.
 * `course_classes` bisa dibaca semua user, jadi kepemilikan dicek eksplisit (lecturer_id = saya);
 * kelas dosen lain → 404. Otorisasi tulis tetap di RLS (is_class_lecturer).
 */
export const getTeachingClass = cache(async (classId: string, lecturerId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_classes")
    .select(
      "id, class_name, day, start_time, end_time, room, capacity, weight_assignment, weight_mid, weight_final, weight_attendance, period_id, academic_periods(name, is_active), courses(id, code, name, credits, description, syllabus)",
    )
    .eq("id", classId)
    .eq("lecturer_id", lecturerId)
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return data;
});

export type TeachingClass = Awaited<ReturnType<typeof getTeachingClass>>;

/** Ringkasan header kelas: peserta aktif, pertemuan yang sudah dibuka, rata-rata kehadiran (selain alpa, sama dengan matriks). */
export async function getTeachingClassStats(classId: string) {
  const supabase = await createClient();
  const [enr, ses] = await Promise.all([
    supabase
      .from("enrollments")
      .select("student_id", { count: "exact", head: true })
      .eq("class_id", classId)
      .eq("status", "active"),
    supabase.from("attendance_sessions").select("id, attendance_records(status)").eq("class_id", classId),
  ]);
  if (enr.error) throw enr.error;
  if (ses.error) throw ses.error;
  const students = enr.count ?? 0;
  const sessions = ses.data.length;
  const hadir = ses.data.reduce(
    (n, s) => n + s.attendance_records.filter((r) => r.status !== "alpha").length,
    0,
  );
  const slots = students * sessions;
  return { students, sessions, avgPresence: slots > 0 ? Math.round((hadir / slots) * 100) : null };
}

/** Materi seluruh pertemuan kelas (dosen melihat semua, termasuk tanpa signed URL). */
export async function getClassMaterials(classId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("materials")
    .select(
      "id, meeting_number, title, description, type, storage_path, external_url, file_name, file_size, sort_order, created_at",
    )
    .eq("class_id", classId)
    .order("meeting_number")
    .order("sort_order")
    .order("created_at");
  if (error) throw error;
  return data;
}

export type ClassMaterial = Awaited<ReturnType<typeof getClassMaterials>>[number];

export async function getClassAnnouncements(classId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, is_pinned, published_at, updated_at")
    .eq("class_id", classId)
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false });
  if (error) throw error;
  return data;
}

/** FR-KLS-04 — peserta aktif + % kehadiran (sesi yang sudah ditutup). */
export async function getClassRoster(classId: string) {
  const supabase = await createClient();
  const [enr, sessions] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "id, student_id, student:profiles!student_id(full_name, nim, email, phone, study_programs(name))",
      )
      .eq("class_id", classId)
      .eq("status", "active"),
    supabase
      .from("attendance_sessions")
      .select("id, closed_at, attendance_records(student_id, status)")
      .eq("class_id", classId)
      .not("closed_at", "is", null),
  ]);
  if (enr.error) throw enr.error;
  if (sessions.error) throw sessions.error;

  const held = sessions.data.length;
  const present = new Map<string, number>();
  for (const s of sessions.data) {
    for (const r of s.attendance_records) {
      if (r.status !== "alpha") present.set(r.student_id, (present.get(r.student_id) ?? 0) + 1);
    }
  }
  return {
    held,
    students: enr.data
      .map((e) => ({
        enrollmentId: e.id,
        studentId: e.student_id,
        name: e.student?.full_name ?? "",
        nim: e.student?.nim ?? "",
        email: e.student?.email ?? "",
        phone: e.student?.phone ?? null,
        program: e.student?.study_programs?.name ?? null,
        percent: held ? Math.round(((present.get(e.student_id) ?? 0) / held) * 100) : null,
      }))
      .sort((a, b) => a.nim.localeCompare(b.nim)),
  };
}

/** Bobot terkunci bila seluruh peserta sudah punya nilai final. */
export async function getGradeLockState(classId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select("id, grades(is_finalized)")
    .eq("class_id", classId)
    .eq("status", "active");
  if (error) throw error;
  const finalized = data.filter((e) => e.grades?.is_finalized).length;
  return { total: data.length, finalized, locked: data.length > 0 && finalized === data.length };
}
