import type { Enums } from "@/types/database.types";

export const EXAM_TYPES = ["uts", "uas"] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

/** Silabus 16 pertemuan: UTS di pertemuan 8, UAS di pertemuan 16. */
export const EXAM: Record<ExamType, { short: string; label: string; meeting: number }> = {
  uts: { short: "UTS", label: "Ujian Tengah Semester", meeting: 8 },
  uas: { short: "UAS", label: "Ujian Akhir Semester", meeting: 16 },
};

/** Pertemuan yang dihitung untuk syarat kehadiran: sebelum ujian, tanpa pertemuan ujian itu sendiri. */
export function countsTowardExam(exam: ExamType, meeting: number) {
  if (meeting >= EXAM[exam].meeting) return false;
  return meeting !== EXAM.uts.meeting;
}

export type MeetingRecord = {
  meeting: number;
  closed: boolean;
  status: Enums<"attendance_status"> | null;
};

/**
 * Kelayakan ikut ujian per mata kuliah. Kehadiran = (hadir + izin + sakit) / sesi yang sudah ditutup,
 * sama dengan rekap absensi. Tanpa sesi tercatat → layak (tidak ada dasar untuk menolak).
 */
export function examEligibility(records: MeetingRecord[], exam: ExamType, minPercent: number) {
  let held = 0;
  let present = 0;
  for (const r of records) {
    if (!r.closed || !countsTowardExam(exam, r.meeting)) continue;
    held++;
    if (r.status && r.status !== "alpha") present++;
  }
  const percent = held ? Math.round((present / held) * 100) : null;
  return { held, present, percent, eligible: percent === null || percent >= minPercent };
}

/** Nomor kartu deterministik & pendek (bukan rahasia): periode-jenis-6 digit akhir NIM. */
export function examCardNumber(periodCode: string, exam: ExamType, nim: string | null) {
  return `${periodCode}-${EXAM[exam].short}-${(nim ?? "000000").slice(-6)}`;
}

/** Ujian yang relevan sekarang: UAS setelah 8 minggu perkuliahan berjalan, selain itu UTS. */
export function defaultExam(periodStart: string, nowMs: number): ExamType {
  const weeks = (nowMs - new Date(`${periodStart}T00:00:00+07:00`).getTime()) / (7 * 86_400_000);
  return weeks >= 8 ? "uas" : "uts";
}
