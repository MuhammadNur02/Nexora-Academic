import "server-only";

import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import type { AttendanceStatus } from "./attendance-rules";

type Counts = Record<AttendanceStatus, number>;
const emptyCounts = (): Counts => ({ hadir: 0, izin: 0, sakit: 0, alpha: 0 });

/** Semua sesi kelas + rekap jumlah status + matriks peserta × pertemuan. */
export async function getClassAttendanceOverview(classId: string) {
  const supabase = await createClient();
  const [sessions, enr] = await Promise.all([
    supabase
      .from("attendance_sessions")
      .select(
        "id, meeting_number, topic, opened_at, expires_at, closed_at, attendance_records(student_id, status)",
      )
      .eq("class_id", classId)
      .order("meeting_number"),
    supabase
      .from("enrollments")
      .select("student_id, student:profiles!student_id(full_name, nim)")
      .eq("class_id", classId)
      .eq("status", "active"),
  ]);
  if (sessions.error) throw sessions.error;
  if (enr.error) throw enr.error;

  const list = sessions.data.map((s) => {
    const counts = emptyCounts();
    for (const r of s.attendance_records) counts[r.status]++;
    return {
      id: s.id,
      meeting: s.meeting_number,
      topic: s.topic,
      openedAt: s.opened_at,
      expiresAt: s.expires_at,
      closedAt: s.closed_at,
      counts,
    };
  });
  const students = enr.data
    .map((e) => {
      const cells: Partial<Record<number, AttendanceStatus>> = {};
      for (const s of sessions.data) {
        const r = s.attendance_records.find((x) => x.student_id === e.student_id);
        if (r) cells[s.meeting_number] = r.status;
      }
      return { studentId: e.student_id, name: e.student?.full_name ?? "", nim: e.student?.nim ?? "", cells };
    })
    .sort((a, b) => a.nim.localeCompare(b.nim));
  return { sessions: list, students, total: students.length, nowMs: Date.now() };
}
export type AttendanceOverview = Awaited<ReturnType<typeof getClassAttendanceOverview>>;

/** Detail satu sesi: token (hanya dosen pengampu via RLS lecturer_read) + status tiap peserta. */
export async function getAttendanceSession(sessionId: string, classId: string) {
  const supabase = await createClient();
  const { data: s, error } = await supabase
    .from("attendance_sessions")
    .select("id, class_id, meeting_number, topic, token, opened_at, expires_at, closed_at")
    .eq("id", sessionId)
    .eq("class_id", classId)
    .maybeSingle();
  if (error) throw error;
  if (!s) notFound();
  const [recs, enr] = await Promise.all([
    supabase
      .from("attendance_records")
      .select("student_id, status, method, checked_in_at, note, updated_at")
      .eq("session_id", sessionId),
    supabase
      .from("enrollments")
      .select("student_id, student:profiles!student_id(full_name, nim)")
      .eq("class_id", classId)
      .eq("status", "active"),
  ]);
  if (recs.error) throw recs.error;
  if (enr.error) throw enr.error;
  const byStudent = new Map(recs.data.map((r) => [r.student_id, r]));
  const rows = enr.data
    .map((e) => {
      const r = byStudent.get(e.student_id);
      return {
        studentId: e.student_id,
        name: e.student?.full_name ?? "",
        nim: e.student?.nim ?? "",
        status: r?.status ?? null,
        method: r?.method ?? null,
        checkedInAt: r?.checked_in_at ?? null,
        note: r?.note ?? null,
      };
    })
    .sort((a, b) => a.nim.localeCompare(b.nim));
  return { session: s, rows, nowMs: Date.now() };
}
export type AttendanceSessionDetail = Awaited<ReturnType<typeof getAttendanceSession>>;
