import "server-only";

import { formatInTimeZone } from "date-fns-tz";
import { notFound } from "next/navigation";

import { getActiveKrsOfStudent } from "@/features/krs/queries";
import { createClient } from "@/lib/supabase/server";

import type { AdviseeFilter } from "./rules";

/** FR-PRW-01 — mahasiswa bimbingan + status KRS periode aktif + IPK. */
export async function getAdvisees(advisorId: string, filter: AdviseeFilter) {
  const supabase = await createClient();
  const { data: students, error } = await supabase
    .from("profiles")
    .select("id, full_name, nim, entry_year, current_semester, study_programs(name)")
    .eq("advisor_id", advisorId)
    .eq("role", "mahasiswa")
    .order("nim");
  if (error) throw error;
  const ids = students.map((s) => s.id);
  const [krs, gpa, period] = await Promise.all([
    supabase
      .from("krs")
      .select(
        "id, student_id, status, total_credits, max_credits, submitted_at, reviewed_at, academic_periods!inner(is_active)",
      )
      .in("student_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"])
      .eq("academic_periods.is_active", true),
    supabase
      .from("v_student_cumulative_gpa")
      .select("student_id, ipk, credits_passed")
      .in("student_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]),
    supabase.from("academic_periods").select("name, krs_close_at").eq("is_active", true).maybeSingle(),
  ]);
  if (krs.error) throw krs.error;
  if (gpa.error) throw gpa.error;
  if (period.error) throw period.error;
  const krsBy = new Map(krs.data.map((k) => [k.student_id, k]));
  const gpaBy = new Map(gpa.data.map((g) => [g.student_id, g]));
  const all = students.map((s) => {
    const k = krsBy.get(s.id);
    const g = gpaBy.get(s.id);
    return {
      id: s.id,
      name: s.full_name,
      nim: s.nim ?? "",
      semester: s.current_semester,
      entryYear: s.entry_year,
      program: s.study_programs?.name ?? null,
      ipk: g?.ipk === null || g?.ipk === undefined ? null : Number(g.ipk),
      creditsPassed: g?.credits_passed ?? 0,
      krs: k
        ? {
            id: k.id,
            status: k.status,
            credits: k.total_credits,
            maxCredits: k.max_credits,
            submittedAt: k.submitted_at,
            reviewedAt: k.reviewed_at,
          }
        : null,
    };
  });
  const counts = {
    semua: all.length,
    submitted: all.filter((a) => a.krs?.status === "submitted").length,
    approved: all.filter((a) => a.krs?.status === "approved").length,
    rejected: all.filter((a) => a.krs?.status === "rejected").length,
    draft: all.filter((a) => a.krs?.status === "draft").length,
    belum: all.filter((a) => !a.krs).length,
  } satisfies Record<AdviseeFilter, number>;
  const rows =
    filter === "semua"
      ? all
      : filter === "belum"
        ? all.filter((a) => !a.krs)
        : all.filter((a) => a.krs?.status === filter);
  const years = all.flatMap((a) => (a.entryYear ? [a.entryYear] : []));
  const waiting = all.flatMap((a) =>
    a.krs?.status === "submitted" && a.krs.submittedAt ? [a.krs.submittedAt] : [],
  );
  return {
    rows,
    counts,
    period: period.data ? { name: period.data.name, krsCloseAt: period.data.krs_close_at } : null,
    entryYears: years.length ? { min: Math.min(...years), max: Math.max(...years) } : null,
    oldestWaiting: waiting.sort()[0] ?? null,
  };
}
export type Advisee = Awaited<ReturnType<typeof getAdvisees>>["rows"][number];

/** FR-PRW-02 — detail mahasiswa bimbingan: identitas, IPK/IPS, KRS periode aktif. */
export async function getAdviseeDetail(studentId: string, advisorId: string) {
  const supabase = await createClient();
  const { data: s, error } = await supabase
    .from("profiles")
    .select("id, full_name, nim, email, phone, entry_year, current_semester, study_programs(name, degree)")
    .eq("id", studentId)
    .eq("advisor_id", advisorId)
    .eq("role", "mahasiswa")
    .maybeSingle();
  if (error) throw error;
  if (!s) notFound();
  const [krs, cum, sem] = await Promise.all([
    getActiveKrsOfStudent(s.id),
    supabase
      .from("v_student_cumulative_gpa")
      .select("ipk, credits_passed")
      .eq("student_id", s.id)
      .maybeSingle(),
    supabase
      .from("v_student_semester_gpa")
      .select("period_code, period_name, ips, credits")
      .eq("student_id", s.id)
      .order("period_code"),
  ]);
  if (cum.error) throw cum.error;
  if (sem.error) throw sem.error;
  return {
    student: s,
    krs,
    ipk: cum.data?.ipk === null || cum.data?.ipk === undefined ? null : Number(cum.data.ipk),
    creditsPassed: cum.data?.credits_passed ?? 0,
    semesters: sem.data.map((x) => ({
      code: x.period_code ?? "",
      name: x.period_name ?? "",
      ips: x.ips === null ? null : Number(x.ips),
      credits: x.credits ?? 0,
    })),
  };
}
export type AdviseeDetail = Awaited<ReturnType<typeof getAdviseeDetail>>;

/** Jadwal perwalian mendatang milik dosen wali + daftar bimbingan untuk pilihan peserta. */
export async function getAdvisingSchedule(advisorId: string) {
  const supabase = await createClient();
  const nowMs = Date.now();
  const since = new Date(nowMs - 3 * 3_600_000).toISOString();
  const [sessions, students] = await Promise.all([
    supabase
      .from("advising_sessions")
      .select("id, starts_at, duration_minutes, location, note, student_id")
      .eq("advisor_id", advisorId)
      .gte("starts_at", since)
      .order("starts_at")
      .limit(20),
    supabase
      .from("profiles")
      .select("id, full_name, nim")
      .eq("advisor_id", advisorId)
      .eq("role", "mahasiswa")
      .order("full_name"),
  ]);
  if (sessions.error) throw sessions.error;
  if (students.error) throw students.error;
  const nameOf = new Map(students.data.map((s) => [s.id, s.full_name]));
  return {
    sessions: sessions.data.map((s) => ({
      id: s.id,
      startsAt: s.starts_at,
      durationMinutes: s.duration_minutes,
      location: s.location,
      note: s.note,
      studentName: s.student_id ? (nameOf.get(s.student_id) ?? "Mahasiswa") : null,
    })),
    students: students.data.map((s) => ({ id: s.id, name: s.full_name, nim: s.nim })),
    /** Tanggal besok (WIB) sebagai nilai awal form. */
    tomorrow: formatInTimeZone(nowMs + 86_400_000, "Asia/Jakarta", "yyyy-MM-dd"),
    today: formatInTimeZone(nowMs, "Asia/Jakarta", "yyyy-MM-dd"),
  };
}

export type AdvisingSchedule = Awaited<ReturnType<typeof getAdvisingSchedule>>;
