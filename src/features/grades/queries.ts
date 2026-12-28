import "server-only";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import { bestPerCourse, gpaTrend, graduationPredicate, PASS_GRADE_POINT, weightedGpa } from "./utils";

export type AssignmentScore = {
  id: string;
  title: string;
  score: number | null;
  maxScore: number;
  weight: number;
};

export type KhsRow = {
  enrollmentId: string;
  classId: string;
  courseId: string;
  courseCode: string;
  courseName: string;
  credits: number;
  periodCode: string;
  weights: { assignment: number; mid: number; final: number; attendance: number };
  assignmentScore: number | null;
  midScore: number | null;
  finalScore: number | null;
  attendanceScore: number | null;
  /** Hanya terisi bila nilai sudah final (FR-KHS-02) */
  totalScore: number | null;
  letter: string | null;
  gradePoint: number | null;
  isFinalized: boolean;
  assignments: AssignmentScore[];
};

export type KhsPeriod = { id: string; code: string; name: string; isActive: boolean };

/** Semua nilai mahasiswa sendiri (RLS `student_read_own`), dikelompokkan per semester. */
export async function getStudentGrades(profile: CurrentProfile) {
  const supabase = await createClient();

  const [enr, cumulative] = await Promise.all([
    supabase
      .from("enrollments")
      .select(
        "id, status, course_classes!inner(id, weight_assignment, weight_mid, weight_final, weight_attendance, academic_periods!inner(id, code, name, is_active), courses!inner(id, code, name, credits)), grades(assignment_score, mid_score, final_score, attendance_score, total_score, letter, grade_point, is_finalized)",
      )
      .eq("student_id", profile.id)
      .in("status", ["active", "completed"]),
    supabase
      .from("v_student_cumulative_gpa")
      .select("ipk, credits_passed, credits_taken")
      .eq("student_id", profile.id)
      .maybeSingle(),
  ]);
  if (enr.error) throw enr.error;
  if (cumulative.error) throw cumulative.error;

  const classIds = (enr.data ?? []).map((e) => e.course_classes.id);
  const asg = classIds.length
    ? await supabase
        .from("assignments")
        .select("id, class_id, title, max_score, weight, due_at, submissions(score, status)")
        .in("class_id", classIds)
        .eq("is_published", true)
        .eq("submissions.student_id", profile.id)
        .order("due_at")
    : { data: [], error: null };
  if (asg.error) throw asg.error;

  const byClass = new Map<string, AssignmentScore[]>();
  for (const a of asg.data ?? []) {
    const sub = a.submissions[0];
    const list = byClass.get(a.class_id) ?? [];
    list.push({
      id: a.id,
      title: a.title,
      score: sub?.status === "graded" ? sub.score : null,
      maxScore: a.max_score,
      weight: a.weight,
    });
    byClass.set(a.class_id, list);
  }

  const periods = new Map<string, KhsPeriod>();
  const rows: KhsRow[] = (enr.data ?? []).map((e) => {
    const cc = e.course_classes;
    const p = cc.academic_periods;
    periods.set(p.code, { id: p.id, code: p.code, name: p.name, isActive: p.is_active });
    const g = e.grades;
    const fin = g?.is_finalized ?? false;
    return {
      enrollmentId: e.id,
      classId: cc.id,
      courseId: cc.courses.id,
      courseCode: cc.courses.code,
      courseName: cc.courses.name,
      credits: cc.courses.credits,
      periodCode: p.code,
      weights: {
        assignment: cc.weight_assignment,
        mid: cc.weight_mid,
        final: cc.weight_final,
        attendance: cc.weight_attendance,
      },
      assignmentScore: g?.assignment_score ?? null,
      midScore: g?.mid_score ?? null,
      finalScore: g?.final_score ?? null,
      attendanceScore: g?.attendance_score ?? null,
      totalScore: fin ? (g?.total_score ?? null) : null,
      letter: fin ? (g?.letter ?? null) : null,
      gradePoint: fin ? (g?.grade_point ?? null) : null,
      isFinalized: fin,
      assignments: byClass.get(cc.id) ?? [],
    };
  });
  rows.sort((a, b) => a.courseCode.localeCompare(b.courseCode));

  const entries = rows.map((r) => ({ ...r, gradePoint: r.gradePoint }));
  return {
    periods: [...periods.values()].sort((a, b) => b.code.localeCompare(a.code)),
    rows,
    trend: gpaTrend(entries),
    ipk: cumulative.data?.ipk ?? null,
    creditsPassed: cumulative.data?.credits_passed ?? 0,
  };
}

export type StudentGrades = Awaited<ReturnType<typeof getStudentGrades>>;

/** FR-KHS-05: mata kuliah lulus (nilai terbaik per MK), total SKS, IPK, predikat. */
export async function getTranscript(profile: CurrentProfile) {
  const supabase = await createClient();
  const [grades, me] = await Promise.all([
    getStudentGrades(profile),
    supabase
      .from("profiles")
      .select("full_name, nim, entry_year, study_programs(name, degree, total_credits, faculties(name))")
      .eq("id", profile.id)
      .single(),
  ]);
  if (me.error) throw me.error;

  const passed = bestPerCourse(grades.rows)
    .filter((r) => (r.gradePoint ?? 0) >= PASS_GRADE_POINT)
    .sort((a, b) => a.periodCode.localeCompare(b.periodCode) || a.courseCode.localeCompare(b.courseCode));
  const totalCredits = passed.reduce((s, r) => s + r.credits, 0);
  // IPK resmi dari view DB; fallback hitung lokal (identik) bila view kosong
  const ipk = grades.ipk ?? weightedGpa(passed);

  return {
    student: me.data,
    periods: grades.periods,
    courses: passed,
    totalCredits,
    ipk,
    predicate: graduationPredicate(ipk),
    trend: grades.trend,
    /** Waktu data diambil (untuk label "Data per …"). */
    asOf: new Date().toISOString(),
  };
}

export type Transcript = Awaited<ReturnType<typeof getTranscript>>;
