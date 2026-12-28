import "server-only";

import { cache } from "react";

import { getExamMinAttendance } from "@/features/academic-rules/queries";
import { getStudentAttendance } from "@/features/attendance/queries";
import type { CurrentProfile } from "@/lib/auth";
import { formatInTimeZone } from "date-fns-tz";

import { siteConfig } from "@/config/site";
import { formatDueRelative } from "@/lib/format";
import { nowTimeWib, todayDay } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";

import { attendanceSummary, classPhase, creditProgress, upcomingClasses, weekDays } from "./utils";

/**
 * Query dashboard mahasiswa dipecah per tile (masing-masing di <Suspense> sendiri — T4.1.9).
 * Data bersama (periode aktif, kelas yang diikuti) didedup per request lewat React cache().
 * Semua query memakai sesi user → dibatasi RLS.
 */

export const getActivePeriod = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("academic_periods")
    .select("id, code, name, start_date, krs_open_at, krs_close_at")
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
});

const getEnrolledClasses = cache(async (studentId: string) => {
  const period = await getActivePeriod();
  if (!period) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("enrollments")
    .select(
      "class_id, course_classes!inner(id, class_name, day, start_time, end_time, room, period_id, courses(code, name, credits), lecturer:profiles!lecturer_id(full_name))",
    )
    .eq("student_id", studentId)
    .eq("status", "active")
    .eq("course_classes.period_id", period.id);
  if (error) throw error;
  return data.map((e) => e.course_classes);
});

/** Kode MK semester berjalan — acuan warna identitas mata kuliah di semua tile. */
export const getEnrolledCourseCodes = cache(async (studentId: string) => {
  const classes = await getEnrolledClasses(studentId);
  return classes.map((c) => c.courses?.code).filter((c): c is string => Boolean(c));
});

/** FR-DSM-01 + FR-DSM-03 */
export const getGpaTile = cache(async (profile: CurrentProfile) => {
  const supabase = await createClient();
  const [cumulative, semesters, program] = await Promise.all([
    supabase
      .from("v_student_cumulative_gpa")
      .select("ipk, credits_passed")
      .eq("student_id", profile.id)
      .maybeSingle(),
    supabase
      .from("v_student_semester_gpa")
      .select("period_code, period_name, ips, credits")
      .eq("student_id", profile.id)
      .order("period_code", { ascending: true }),
    profile.study_program_id
      ? supabase.from("study_programs").select("total_credits").eq("id", profile.study_program_id).single()
      : Promise.resolve({ data: null, error: null }),
  ]);
  for (const r of [cumulative, semesters, program]) if (r.error) throw r.error;

  const list = (semesters.data ?? []).filter((s) => s.ips != null);
  const last = list.at(-1) ?? null;
  const prev = list.at(-2) ?? null;
  return {
    ipk: cumulative.data?.ipk ?? null,
    lastIps: last?.ips ?? null,
    lastIpsDelta: last?.ips != null && prev?.ips != null ? last.ips - prev.ips : null,
    lastSemesterName: last?.period_name ?? null,
    semesters: list,
    credits: creditProgress(cumulative.data?.credits_passed ?? 0, program.data?.total_credits ?? 144),
  };
});

/** FR-DSM-06 */
export const getKrsTile = cache(async (profile: CurrentProfile) => {
  const period = await getActivePeriod();
  if (!period) return { period: null, krs: null, krsOpen: false };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("krs")
    .select("status, total_credits, max_credits, review_note")
    .eq("student_id", profile.id)
    .eq("period_id", period.id)
    .maybeSingle();
  if (error) throw error;
  const now = Date.now();
  return {
    period,
    krs: data,
    krsOpen: now >= Date.parse(period.krs_open_at) && now <= Date.parse(period.krs_close_at),
  };
});

/**
 * FR-DSM-02 — jadwal: strip Senin–Sabtu pekan ini (titik per kelas), kelas hari ini + fase
 * (selesai/berlangsung/akan datang) + sesi absensi terbuka, dan 3 pertemuan berikutnya.
 */
export async function getTodayTile(profile: CurrentProfile) {
  const [classes, attendance] = await Promise.all([
    getEnrolledClasses(profile.id),
    getStudentAttendance(profile),
  ]);
  const nowDate = new Date();
  const day = todayDay(nowDate);
  const now = nowTimeWib(nowDate);
  const todayIso = formatInTimeZone(nowDate, siteConfig.timeZone, "yyyy-MM-dd");
  const week = weekDays(todayIso, Number(formatInTimeZone(nowDate, siteConfig.timeZone, "i")));
  const openByClass = new Map(
    attendance.openSessions.map((s) => [s.classId, { checkedIn: s.checkedIn }] as const),
  );
  const byTime = (a: { start_time: string }, b: { start_time: string }) =>
    a.start_time.localeCompare(b.start_time);

  const today = day
    ? classes
        .filter((c) => c.day === day)
        .sort(byTime)
        .map((c) => ({
          ...c,
          phase: classPhase(c.start_time, c.end_time, now),
          session: openByClass.get(c.id) ?? null,
        }))
    : [];
  return {
    today,
    todayIso,
    week: week.map((d) => ({
      ...d,
      codes: classes
        .filter((c) => c.day === d.day)
        .sort(byTime)
        .map((c) => c.courses?.code ?? ""),
    })),
    upcoming: upcomingClasses(classes, week, 3),
    classCount: classes.length,
    openSessionCount: attendance.openSessions.length,
  };
}

/** FR-DSM-04 — 5 tugas BELUM dikumpulkan dengan tenggat terdekat (yang masih bisa dikumpulkan). */
export const getDeadlineTile = cache(async (profile: CurrentProfile) => {
  const classes = await getEnrolledClasses(profile.id);
  if (!classes.length) return { items: [], nowMs: Date.now() };
  const supabase = await createClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("assignments")
    .select("id, title, due_at, course_classes(class_name, courses(code, name)), submissions(id)")
    .in(
      "class_id",
      classes.map((c) => c.id),
    )
    .eq("is_published", true)
    .gt("due_at", nowIso)
    .eq("submissions.student_id", profile.id)
    .order("due_at", { ascending: true })
    .limit(25);
  if (error) throw error;
  const nowMs = Date.parse(nowIso);
  const items = data
    .filter((a) => a.submissions.length === 0)
    .slice(0, 5)
    .map((a) => ({
      id: a.id,
      title: a.title,
      dueAt: a.due_at,
      dueLabel: formatDueRelative(a.due_at, nowMs),
      dueSoon: Date.parse(a.due_at) - nowMs < 3 * 86_400_000,
      dueUrgent: Date.parse(a.due_at) - nowMs < 86_400_000,
      course: a.course_classes?.courses?.name ?? "",
      courseCode: a.course_classes?.courses?.code ?? null,
      className: a.course_classes?.class_name ?? "",
    }));
  return { items, nowMs };
});

/** FR-DSM-05 — 5 pengumuman terbaru (kampus + kelas yang diikuti; RLS), pinned di atas. */
export async function getAnnouncementTile() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("announcements")
    .select("id, title, body, published_at, is_pinned, course_classes(class_name, courses(code, name))")
    .lte("published_at", new Date().toISOString())
    .order("is_pinned", { ascending: false })
    .order("published_at", { ascending: false })
    .limit(5);
  if (error) throw error;
  return data;
}

/** FR-DSM-07 */
export async function getAttendanceTile(profile: CurrentProfile) {
  const [{ classes }, minPercent] = await Promise.all([
    getStudentAttendance(profile),
    getExamMinAttendance(),
  ]);
  return {
    ...attendanceSummary(
      classes.map((c) => ({ classId: c.classId, label: c.courseName, percent: c.percent })),
      minPercent,
    ),
    classes: classes.map((c) => ({
      classId: c.classId,
      code: c.courseCode,
      name: c.courseName,
      percent: c.percent,
    })),
    classCount: classes.length,
    minPercent,
  };
}
