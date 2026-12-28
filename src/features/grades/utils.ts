/** Perhitungan KHS/transkrip murni (diuji unit). Sumber kebenaran tetap DB (view IPS/IPK). */

export type GradeEntry = {
  periodCode: string;
  courseId: string;
  credits: number;
  gradePoint: number | null;
  isFinalized: boolean;
};

/** Ambang lulus mata kuliah — sama dengan `v_student_cumulative_gpa` (grade_point >= 1). */
export const PASS_GRADE_POINT = 1;

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Nilai terbaik per mata kuliah (mengulang → yang tertinggi dipakai), hanya nilai final. */
export function bestPerCourse<T extends GradeEntry>(entries: readonly T[]): T[] {
  const best = new Map<string, T>();
  for (const e of entries) {
    if (!e.isFinalized || e.gradePoint == null) continue;
    const cur = best.get(e.courseId);
    if (!cur || (cur.gradePoint ?? 0) < e.gradePoint) best.set(e.courseId, e);
  }
  return [...best.values()];
}

export function weightedGpa(entries: readonly GradeEntry[]): number | null {
  const credits = entries.reduce((s, e) => s + e.credits, 0);
  if (!credits) return null;
  return round2(entries.reduce((s, e) => s + (e.gradePoint ?? 0) * e.credits, 0) / credits);
}

export type TrendPoint = { periodCode: string; ips: number | null; ipk: number | null };

/** FR-KHS-04: IPS per semester + IPK kumulatif sampai semester itu. Semester tanpa nilai final dilewati. */
export function gpaTrend(entries: readonly GradeEntry[]): TrendPoint[] {
  const periods = [...new Set(entries.map((e) => e.periodCode))].sort();
  const out: TrendPoint[] = [];
  for (const p of periods) {
    const sem = entries.filter((e) => e.periodCode === p && e.isFinalized && e.gradePoint != null);
    if (sem.length === 0) continue;
    const upTo = bestPerCourse(entries.filter((e) => e.periodCode <= p));
    out.push({ periodCode: p, ips: weightedGpa(sem), ipk: weightedGpa(upTo) });
  }
  return out;
}

/**
 * Predikat kelulusan (Permendikbud No. 3/2020 Pasal 27). SESUAIKAN dengan pedoman akademik Nexora.
 * "Pujian" juga mensyaratkan masa studi — ditampilkan sebagai predikat sementara.
 */
export function graduationPredicate(ipk: number | null): string | null {
  if (ipk == null) return null;
  if (ipk > 3.5) return "Pujian (Cum Laude)";
  if (ipk > 3.0) return "Sangat Memuaskan";
  if (ipk >= 2.76) return "Memuaskan";
  return null;
}
