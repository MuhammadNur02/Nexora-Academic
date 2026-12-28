import "server-only";

import { formatInTimeZone } from "date-fns-tz";

import type { CurrentProfile } from "@/lib/auth";
import { todayDay } from "@/lib/schedule";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";

/**
 * Data dashboard per peran. Semua query memakai sesi user → dibatasi RLS;
 * filter eksplisit (student_id / lecturer_id) hanya untuk efisiensi, bukan keamanan.
 */

async function getActivePeriod(supabase: ServerSupabase) {
  const { data, error } = await supabase
    .from("academic_periods")
    .select("id, code, name, krs_open_at, krs_close_at")
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data;
}

const classSelect =
  "id, class_name, day, start_time, end_time, room, courses(code, name, credits), lecturer:profiles!lecturer_id(full_name)" as const;

export async function getLecturerDashboard(profile: CurrentProfile) {
  const supabase = await createClient();
  const period = await getActivePeriod(supabase);
  if (!period) {
    return {
      period: null,
      classes: [],
      today: [],
      ungraded: 0,
      ungradedByAssignment: [],
      studentCount: 0,
      pendingKrs: [],
      openSessions: new Map<string, string>(),
      attendanceByClass: [],
    };
  }

  const [classes, ungraded, pendingKrs] = await Promise.all([
    supabase
      .from("course_classes")
      .select(`${classSelect}, enrollments(count)`)
      .eq("lecturer_id", profile.id)
      .eq("period_id", period.id)
      .eq("enrollments.status", "active")
      .order("day")
      .order("start_time"),
    supabase
      .from("submissions")
      .select(
        "id, assignments!inner(id, title, due_at, class_id, course_classes!inner(lecturer_id, period_id, class_name, courses(code, name)))",
        {
          count: "exact",
        },
      )
      .neq("status", "graded")
      .eq("assignments.course_classes.lecturer_id", profile.id)
      .eq("assignments.course_classes.period_id", period.id),
    supabase
      .from("krs")
      .select(
        "id, student_id, total_credits, submitted_at, student:profiles!student_id!inner(full_name, nim, advisor_id)",
      )
      .eq("period_id", period.id)
      .eq("status", "submitted")
      .eq("student.advisor_id", profile.id)
      .order("submitted_at", { ascending: true }),
  ]);
  for (const r of [classes, ungraded, pendingKrs]) if (r.error) throw r.error;

  const list = (classes.data ?? []).map((c) => ({ ...c, students: c.enrollments[0]?.count ?? 0 }));
  const day = todayDay();
  const today = day ? list.filter((c) => c.day === day) : [];
  const classIds = list.map((c) => c.id);
  const none = ["00000000-0000-0000-0000-000000000000"];

  // FR-DSD-01/04: sesi terbuka (untuk tombol QR) & rata-rata kehadiran per kelas
  const { data: sessions, error: sErr } = await supabase
    .from("attendance_sessions")
    .select("id, class_id, expires_at, closed_at, attendance_records(status)")
    .in("class_id", classIds.length ? classIds : none);
  if (sErr) throw sErr;
  const nowMs = Date.now();
  const openSessions = new Map<string, string>();
  const tally = new Map<string, { present: number; total: number; sessions: number }>();
  for (const s of sessions) {
    if (!s.closed_at && new Date(s.expires_at).getTime() > nowMs) openSessions.set(s.class_id, s.id);
    if (!s.closed_at) continue;
    const t = tally.get(s.class_id) ?? { present: 0, total: 0, sessions: 0 };
    t.sessions++;
    t.total += s.attendance_records.length;
    t.present += s.attendance_records.filter((r) => r.status !== "alpha").length;
    tally.set(s.class_id, t);
  }
  const attendanceByClass = list.map((c) => {
    const t = tally.get(c.id);
    return {
      classId: c.id,
      label: `${c.courses?.code ?? ""} ${c.class_name}`,
      name: c.courses?.name ?? "",
      percent: t && t.total ? Math.round((t.present / t.total) * 100) : null,
      sessions: t?.sessions ?? 0,
    };
  });

  // FR-DSD-02: kelompokkan submission belum dinilai per tugas
  const byAsg = new Map<
    string,
    { id: string; classId: string; title: string; course: string; count: number }
  >();
  for (const sub of ungraded.data ?? []) {
    const a = sub.assignments;
    const cur = byAsg.get(a.id) ?? {
      id: a.id,
      classId: a.class_id,
      title: a.title,
      course: `${a.course_classes.courses?.name ?? ""} · ${a.course_classes.class_name}`,
      count: 0,
    };
    cur.count++;
    byAsg.set(a.id, cur);
  }

  return {
    period,
    classes: list,
    today,
    ungraded: ungraded.count ?? 0,
    ungradedByAssignment: [...byAsg.values()].sort((a, b) => b.count - a.count),
    openSessions,
    attendanceByClass,
    studentCount: list.reduce((s, c) => s + c.students, 0),
    pendingKrs: pendingKrs.data ?? [],
  };
}

export async function getAdminDashboard() {
  const supabase = await createClient();
  const period = await getActivePeriod(supabase);

  const count = (q: PromiseLike<{ count: number | null; error: unknown }>) =>
    Promise.resolve(q).then((r) => {
      if (r.error) throw r.error;
      return r.count ?? 0;
    });

  const head = { count: "exact", head: true } as const;
  const [students, lecturers, courses, classes, krsSubmitted, krsApproved, krsRejected] = await Promise.all([
    count(supabase.from("profiles").select("id", head).eq("role", "mahasiswa")),
    count(supabase.from("profiles").select("id", head).eq("role", "dosen")),
    count(supabase.from("courses").select("id", head)),
    period ? count(supabase.from("course_classes").select("id", head).eq("period_id", period.id)) : 0,
    period
      ? count(supabase.from("krs").select("id", head).eq("period_id", period.id).eq("status", "submitted"))
      : 0,
    period
      ? count(supabase.from("krs").select("id", head).eq("period_id", period.id).eq("status", "approved"))
      : 0,
    period
      ? count(supabase.from("krs").select("id", head).eq("period_id", period.id).eq("status", "rejected"))
      : 0,
  ]);

  // Antrean KRS (diajukan/perlu revisi, terlama dulu) + agenda akademik mendatang (tanggal WIB hari ini ke depan).
  const today = formatInTimeZone(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
  const [queue, agenda] = await Promise.all([
    period
      ? supabase
          .from("krs")
          .select(
            "id, status, total_credits, submitted_at, updated_at, student:profiles!student_id(id, full_name, nim, advisor_id)",
          )
          .eq("period_id", period.id)
          .in("status", ["submitted", "rejected"])
          .order("status", { ascending: true })
          .order("submitted_at", { ascending: true, nullsFirst: false })
          .limit(5)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("calendar_events")
      .select("id, title, category, starts_on, ends_on")
      .gte("ends_on", today)
      .order("starts_on")
      .limit(5),
  ]);
  if (queue.error) throw queue.error;
  if (agenda.error) throw agenda.error;
  const advisorIds = [
    ...new Set(queue.data.flatMap((k) => (k.student?.advisor_id ? [k.student.advisor_id] : []))),
  ];
  const advisors = advisorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", advisorIds)
    : { data: [], error: null };
  if (advisors.error) throw advisors.error;
  const advisorName = new Map(advisors.data.map((a) => [a.id, a.full_name]));

  return {
    period,
    students,
    lecturers,
    courses,
    classes,
    krs: { krsSubmitted, krsApproved, krsRejected },
    queue: queue.data.map((k) => ({
      id: k.id,
      status: k.status,
      credits: k.total_credits,
      submittedAt: k.submitted_at,
      studentId: k.student?.id ?? null,
      name: k.student?.full_name ?? "",
      nim: k.student?.nim ?? "",
      advisor: (k.student?.advisor_id && advisorName.get(k.student.advisor_id)) || null,
    })),
    agenda: agenda.data,
    today,
  };
}
