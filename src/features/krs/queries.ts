import "server-only";

import type { CurrentProfile } from "@/lib/auth";
import type { DayOfWeek } from "@/lib/schedule";
import { createClient } from "@/lib/supabase/server";

export type OfferedClass = {
  id: string;
  className: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  room: string;
  capacity: number;
  enrolled: number;
  lecturer: string | null;
  course: { id: string; code: string; name: string; credits: number; semester: number | null };
};

/** Data halaman KRS: periode aktif, KRS user (jika ada), kelas yang ditawarkan + kuota. */
export async function getKrsPageData(profile: CurrentProfile) {
  const supabase = await createClient();
  const { data: period, error: pErr } = await supabase
    .from("academic_periods")
    .select("id, name, krs_open_at, krs_close_at")
    .eq("is_active", true)
    .maybeSingle();
  if (pErr) throw pErr;
  if (!period) return { period: null } as const;

  const [krs, classes, availability, maxCredits] = await Promise.all([
    supabase
      .from("krs")
      .select(
        "id, status, max_credits, total_credits, review_note, submitted_at, reviewed_at, krs_items(class_id)",
      )
      .eq("student_id", profile.id)
      .eq("period_id", period.id)
      .maybeSingle(),
    supabase
      .from("course_classes")
      .select(
        "id, class_name, day, start_time, end_time, room, capacity, lecturer:profiles!lecturer_id(full_name), courses!inner(id, code, name, credits, recommended_semester, study_program_id)",
      )
      .eq("period_id", period.id)
      .eq("courses.study_program_id", profile.study_program_id ?? "")
      .order("day")
      .order("start_time"),
    supabase.rpc("get_class_availability", { p_period_id: period.id }),
    supabase.rpc("get_max_credits", { p_student_id: profile.id }),
  ]);
  for (const r of [krs, classes, availability, maxCredits]) if (r.error) throw r.error;

  const enrolledBy = new Map((availability.data ?? []).map((a) => [a.class_id, a.enrolled]));
  const offered: OfferedClass[] = (classes.data ?? []).map((c) => ({
    id: c.id,
    className: c.class_name,
    day: c.day,
    startTime: c.start_time,
    endTime: c.end_time,
    room: c.room,
    capacity: c.capacity,
    enrolled: enrolledBy.get(c.id) ?? 0,
    lecturer: c.lecturer?.full_name ?? null,
    course: {
      id: c.courses.id,
      code: c.courses.code,
      name: c.courses.name,
      credits: c.courses.credits,
      semester: c.courses.recommended_semester,
    },
  }));

  const nowMs = Date.now();
  return {
    period: {
      ...period,
      isOpen: nowMs >= Date.parse(period.krs_open_at) && nowMs <= Date.parse(period.krs_close_at),
    },
    krs: krs.data ? { ...krs.data, selectedIds: krs.data.krs_items.map((i) => i.class_id) } : null,
    offered,
    maxCredits: krs.data?.max_credits ?? maxCredits.data ?? 20,
  } as const;
}

export type KrsPageData = Awaited<ReturnType<typeof getKrsPageData>>;

const krsDetailSelect =
  "id, status, total_credits, max_credits, created_at, submitted_at, reviewed_at, review_note, reviewed_by, student_id, academic_periods(id, code, name), krs_items(class_id, course_classes(class_name, day, start_time, end_time, room, courses(code, name, credits), lecturer:profiles!lecturer_id(full_name)))" as const;

type KrsDetailRow = NonNullable<Awaited<ReturnType<typeof fetchKrs>>>;

async function fetchKrs(krsId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("krs").select(krsDetailSelect).eq("id", krsId).maybeSingle();
  if (error) throw error;
  return data;
}

function mapItems(k: KrsDetailRow) {
  return k.krs_items
    .map((i) => i.course_classes)
    .filter((c): c is NonNullable<typeof c> => c != null)
    .map((c) => ({
      code: c.courses?.code ?? "",
      name: c.courses?.name ?? "",
      credits: c.courses?.credits ?? 0,
      className: c.class_name,
      day: c.day,
      startTime: c.start_time,
      endTime: c.end_time,
      room: c.room,
      lecturer: c.lecturer?.full_name ?? null,
    }))
    .sort((a, b) => a.code.localeCompare(b.code));
}

/** FR-KRS-08 — data cetak KRS. RLS: mahasiswa pemilik, dosen wali, atau admin. */
export async function getKrsDocument(krsId: string) {
  const k = await fetchKrs(krsId);
  if (!k) return null;
  const supabase = await createClient();
  const [student, reviewer] = await Promise.all([
    supabase
      .from("profiles")
      .select(
        "full_name, nim, entry_year, current_semester, advisor_id, study_programs(name, degree, faculties(name))",
      )
      .eq("id", k.student_id)
      .single(),
    k.reviewed_by
      ? supabase.from("profiles").select("full_name, nidn").eq("id", k.reviewed_by).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (student.error) throw student.error;
  const advisor =
    student.data.advisor_id && student.data.advisor_id !== k.reviewed_by
      ? (
          await supabase
            .from("profiles")
            .select("full_name, nidn")
            .eq("id", student.data.advisor_id)
            .maybeSingle()
        ).data
      : reviewer.data;
  const items = mapItems(k);
  return {
    id: k.id,
    status: k.status,
    period: k.academic_periods,
    totalCredits: items.reduce((s, i) => s + i.credits, 0),
    maxCredits: k.max_credits,
    reviewedAt: k.reviewed_at,
    submittedAt: k.submitted_at,
    reviewer: reviewer.data,
    advisor,
    student: student.data,
    items,
  };
}

export type KrsDocumentData = NonNullable<Awaited<ReturnType<typeof getKrsDocument>>>;

/** T4.2.10 — semua KRS milik mahasiswa, terbaru dulu. */
export async function getKrsHistory(profile: CurrentProfile) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("krs")
    .select(krsDetailSelect)
    .eq("student_id", profile.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data
    .map((k) => {
      const items = mapItems(k);
      return {
        id: k.id,
        status: k.status,
        periodCode: k.academic_periods?.code ?? "",
        periodName: k.academic_periods?.name ?? "",
        totalCredits: items.reduce((s, i) => s + i.credits, 0),
        maxCredits: k.max_credits,
        submittedAt: k.submitted_at,
        reviewedAt: k.reviewed_at,
        reviewNote: k.review_note,
        items,
      };
    })
    .sort((a, b) => b.periodCode.localeCompare(a.periodCode));
}

/** KRS periode aktif seorang mahasiswa (dibaca dosen wali — RLS advisor_read). */
export async function getActiveKrsOfStudent(studentId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("krs")
    .select(`${krsDetailSelect}, active_period:academic_periods!inner(is_active)`)
    .eq("student_id", studentId)
    .eq("active_period.is_active", true)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const items = mapItems(data);
  return {
    id: data.id,
    status: data.status,
    period: data.academic_periods,
    totalCredits: items.reduce((s, i) => s + i.credits, 0),
    maxCredits: data.max_credits,
    createdAt: data.created_at,
    submittedAt: data.submitted_at,
    reviewedAt: data.reviewed_at,
    reviewNote: data.review_note,
    items,
  };
}
export type ActiveKrs = NonNullable<Awaited<ReturnType<typeof getActiveKrsOfStudent>>>;
