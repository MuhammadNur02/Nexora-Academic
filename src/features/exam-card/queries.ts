import "server-only";

import { cache } from "react";

import { getExamMinAttendance } from "@/features/academic-rules/queries";
import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import {
  defaultExam,
  EXAM,
  examCardNumber,
  examEligibility,
  type ExamType,
  type MeetingRecord,
} from "./rules";

/** Data kartu ujian mahasiswa untuk periode aktif (kelas dari KRS disetujui + kelayakan kehadiran). */
export const getExamCard = cache(async (profile: CurrentProfile, requested: ExamType | null) => {
  const supabase = await createClient();
  const { data: period, error: pErr } = await supabase
    .from("academic_periods")
    .select("id, code, name, start_date, end_date")
    .eq("is_active", true)
    .maybeSingle();
  if (pErr) throw pErr;
  if (!period) return null;
  // Tanpa pilihan eksplisit: ujian yang relevan menurut minggu perkuliahan saat ini
  const exam = requested ?? defaultExam(period.start_date, Date.now());

  const [student, enrollments, records, windowRes, minPercent] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, nim, current_semester, avatar_url, study_programs(name, degree, faculties(name))")
      .eq("id", profile.id)
      .single(),
    supabase
      .from("enrollments")
      .select(
        "class_id, course_classes!inner(id, class_name, period_id, day, start_time, end_time, room, courses(code, name, credits), lecturer:profiles!lecturer_id(full_name))",
      )
      .eq("student_id", profile.id)
      .eq("status", "active")
      .eq("course_classes.period_id", period.id),
    supabase.rpc("my_attendance", { p_period_id: period.id }),
    supabase
      .from("calendar_events")
      .select("title, starts_on, ends_on")
      .eq("category", "ujian")
      .ilike("title", `%(${EXAM[exam].short})%`)
      .gte("starts_on", period.start_date)
      .lte("starts_on", period.end_date)
      .order("starts_on")
      .limit(1)
      .maybeSingle(),
    getExamMinAttendance(),
  ]);
  for (const r of [student, enrollments, records, windowRes]) if (r.error) throw r.error;

  const byClass = new Map<string, MeetingRecord[]>();
  for (const r of records.data ?? []) {
    const list = byClass.get(r.class_id) ?? [];
    list.push({ meeting: r.meeting_number, closed: r.is_closed, status: r.status });
    byClass.set(r.class_id, list);
  }

  const items = (enrollments.data ?? [])
    .map((e) => {
      const c = e.course_classes;
      return {
        classId: e.class_id,
        code: c.courses?.code ?? "",
        name: c.courses?.name ?? "",
        credits: c.courses?.credits ?? 0,
        className: c.class_name,
        lecturer: c.lecturer?.full_name ?? null,
        day: c.day,
        startTime: c.start_time,
        endTime: c.end_time,
        room: c.room,
        ...examEligibility(byClass.get(e.class_id) ?? [], exam, minPercent),
      };
    })
    .sort((a, b) => a.code.localeCompare(b.code));

  const s = student.data;
  if (!s) return null;
  return {
    exam,
    period,
    window: windowRes.data ? { start: windowRes.data.starts_on, end: windowRes.data.ends_on } : null,
    minPercent,
    number: examCardNumber(period.code, exam, s.nim),
    student: {
      name: s.full_name,
      nim: s.nim,
      semester: s.current_semester,
      program: s.study_programs ? `${s.study_programs.degree} ${s.study_programs.name}` : null,
      faculty: s.study_programs?.faculties?.name ?? null,
    },
    items,
    eligibleCount: items.filter((i) => i.eligible).length,
  };
});
export type ExamCardData = NonNullable<Awaited<ReturnType<typeof getExamCard>>>;
