import "server-only";

import { cache } from "react";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Enums } from "@/types/database.types";

export type MeetingCell = {
  meeting: number;
  /** null = belum diadakan; "open" = sesi sedang dibuka & belum check-in */
  state: Enums<"attendance_status"> | "open" | "pending" | null;
};

export type ClassAttendance = {
  classId: string;
  courseCode: string;
  courseName: string;
  className: string;
  counts: Record<Enums<"attendance_status">, number>;
  held: number;
  /** (hadir + izin + sakit) / sesi selesai; null bila belum ada sesi selesai */
  percent: number | null;
  meetings: MeetingCell[];
};

/** Rekap kehadiran per mata kuliah (FR-ABS-01) + sesi yang sedang dibuka. Didedup per request. */
export const getStudentAttendance = cache(async (profile: CurrentProfile) => {
  const supabase = await createClient();
  const { data: period, error: pErr } = await supabase
    .from("academic_periods")
    .select("id, name")
    .eq("is_active", true)
    .maybeSingle();
  if (pErr) throw pErr;
  if (!period) return { period: null, classes: [], openSessions: [], recent: [] };

  const [enrollments, records, open] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "class_id, course_classes!inner(id, class_name, period_id, start_time, end_time, room, courses(code, name), lecturer:profiles!lecturer_id(full_name))",
      )
      .eq("student_id", profile.id)
      .eq("status", "active")
      .eq("course_classes.period_id", period.id),
    supabase.rpc("my_attendance", { p_period_id: period.id }),
    supabase.rpc("my_open_attendance_sessions"),
  ]);
  for (const r of [enrollments, records, open]) if (r.error) throw r.error;

  const byClass = new Map<string, NonNullable<typeof records.data>>();
  for (const r of records.data ?? []) {
    const list = byClass.get(r.class_id) ?? [];
    list.push(r);
    byClass.set(r.class_id, list);
  }

  const classes: ClassAttendance[] = (enrollments.data ?? []).map((e) => {
    const rows = byClass.get(e.class_id) ?? [];
    const counts = { hadir: 0, izin: 0, sakit: 0, alpha: 0 };
    let held = 0;
    for (const r of rows) {
      if (!r.is_closed) continue;
      held++;
      counts[r.status ?? "alpha"]++;
    }
    const meetings: MeetingCell[] = Array.from({ length: 16 }, (_, i) => {
      const r = rows.find((x) => x.meeting_number === i + 1);
      if (!r) return { meeting: i + 1, state: null };
      if (r.status) return { meeting: i + 1, state: r.status };
      return { meeting: i + 1, state: r.is_closed ? "alpha" : "open" };
    });
    const present = counts.hadir + counts.izin + counts.sakit;
    return {
      classId: e.class_id,
      courseCode: e.course_classes.courses?.code ?? "",
      courseName: e.course_classes.courses?.name ?? "",
      className: e.course_classes.class_name,
      counts,
      held,
      percent: held ? Math.round((present / held) * 100) : null,
      meetings,
    };
  });
  classes.sort((a, b) => a.courseCode.localeCompare(b.courseCode));

  const nameOf = new Map(classes.map((c) => [c.classId, `${c.courseName} · ${c.className}`]));
  const infoOf = new Map(
    (enrollments.data ?? []).map((e) => [
      e.class_id,
      {
        courseCode: e.course_classes.courses?.code ?? "",
        courseName: e.course_classes.courses?.name ?? "",
        startTime: e.course_classes.start_time,
        endTime: e.course_classes.end_time,
        room: e.course_classes.room,
        lecturer: e.course_classes.lecturer?.full_name ?? null,
      },
    ]),
  );
  const openSessions = (open.data ?? []).map((s) => ({
    sessionId: s.session_id,
    classId: s.class_id,
    classLabel: nameOf.get(s.class_id) ?? "Kelas",
    info: infoOf.get(s.class_id) ?? null,
    meeting: s.meeting_number,
    topic: s.topic,
    expiresAt: s.expires_at,
    checkedIn: s.already_checked_in,
  }));

  // Check-in terakhir (yang punya waktu check-in), terbaru dulu
  const recent = (records.data ?? [])
    .filter((r) => r.checked_in_at && r.status)
    .sort((a, b) => (b.checked_in_at ?? "").localeCompare(a.checked_in_at ?? ""))
    .slice(0, 3)
    .map((r) => ({
      key: `${r.class_id}-${r.meeting_number}`,
      courseCode: infoOf.get(r.class_id)?.courseCode ?? "",
      courseName: infoOf.get(r.class_id)?.courseName ?? "Kelas",
      meeting: r.meeting_number,
      status: r.status ?? "hadir",
      checkedInAt: r.checked_in_at ?? "",
    }));

  return { period, classes, openSessions, recent };
});
