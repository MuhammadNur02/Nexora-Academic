import "server-only";

import { cache } from "react";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const getEdomQuestions = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("edom_questions")
    .select("id, position, category, text")
    .eq("active", true)
    .order("position");
  if (error) throw error;
  return data;
});

export type EdomQuestion = Awaited<ReturnType<typeof getEdomQuestions>>[number];

/** Kelas mahasiswa pada periode yang EDOM-nya dibuka (atau periode aktif bila belum dibuka). */
export async function getStudentEdom(profile: CurrentProfile) {
  const supabase = await createClient();
  const [enrollments, responses] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "class_id, course_classes!inner(id, class_name, courses(code, name, credits), lecturer:profiles!lecturer_id(full_name), academic_periods!inner(id, name, is_active, edom_open))",
      )
      .eq("student_id", profile.id)
      .neq("status", "dropped"),
    supabase.from("edom_responses").select("class_id, submitted_at").eq("student_id", profile.id),
  ]);
  if (enrollments.error) throw enrollments.error;
  if (responses.error) throw responses.error;
  const done = new Map(responses.data.map((r) => [r.class_id, r.submitted_at]));
  const rows = enrollments.data
    .map((e) => e.course_classes)
    .filter((c) => c.academic_periods.edom_open || c.academic_periods.is_active);
  const openRows = rows.filter((c) => c.academic_periods.edom_open);
  const shown = openRows.length ? openRows : rows.filter((c) => c.academic_periods.is_active);
  const period = shown[0]?.academic_periods ?? null;
  return {
    period: period ? { id: period.id, name: period.name, open: period.edom_open } : null,
    classes: shown
      .map((c) => ({
        classId: c.id,
        code: c.courses?.code ?? "",
        name: c.courses?.name ?? "",
        credits: c.courses?.credits ?? 0,
        className: c.class_name,
        lecturer: c.lecturer?.full_name ?? "—",
        submittedAt: done.get(c.id) ?? null,
      }))
      .sort(
        (a, b) =>
          Number(Boolean(a.submittedAt)) - Number(Boolean(b.submittedAt)) || a.code.localeCompare(b.code),
      ),
  };
}

/** Satu kelas untuk formulir mahasiswa (RLS: hanya peserta). null bila bukan peserta. */
export async function getStudentEdomClass(profile: CurrentProfile, classId: string) {
  const { classes, period } = await getStudentEdom(profile);
  const c = classes.find((x) => x.classId === classId);
  return c && period ? { ...c, period } : null;
}

type SummaryQuestion = {
  id: number;
  position: number;
  category: string;
  text: string;
  average: number | null;
  distribution: number[] | null;
};

export type EdomSummary = {
  responses: number;
  enrolled: number;
  threshold: number;
  visible: boolean;
  average: number | null;
  questions: SummaryQuestion[];
  comments: string[];
};

/** Ringkasan anonim satu kelas (RPC: dosen pengampu / admin; skor kosong bila < ambang). */
export async function getEdomSummary(classId: string): Promise<EdomSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("edom_class_summary", { p_class_id: classId });
  if (error) throw error;
  const d = data as EdomSummary;
  return {
    ...d,
    average: d.average == null ? null : Number(d.average),
    questions: d.questions.map((q) => ({ ...q, average: q.average == null ? null : Number(q.average) })),
  };
}

/** Rekap EDOM per kelas untuk BAAK. */
export async function getEdomOverview(periodId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("edom_period_overview", { p_period_id: periodId });
  if (error) throw error;
  return data.map((r) => ({
    classId: r.class_id,
    code: r.course_code,
    name: r.course_name,
    className: r.class_name,
    lecturer: r.lecturer_name,
    enrolled: r.enrolled,
    responses: r.responses,
    average: r.average == null ? null : Number(r.average),
  }));
}

export type EdomOverviewRow = Awaited<ReturnType<typeof getEdomOverview>>[number];

/** Periode untuk pemilih admin (terbaru dulu). */
export async function getEdomPeriods() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("academic_periods")
    .select("id, code, name, is_active, edom_open")
    .order("code", { ascending: false });
  if (error) throw error;
  return data;
}
