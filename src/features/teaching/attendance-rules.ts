import { z } from "zod";

export const openSessionSchema = z.object({
  classId: z.uuid(),
  meeting: z.coerce.number().int().min(1, { error: "Pertemuan 1–16" }).max(16, { error: "Pertemuan 1–16" }),
  minutes: z.coerce
    .number()
    .int()
    .min(1, { error: "Durasi 1–120 menit" })
    .max(120, { error: "Durasi 1–120 menit" }),
  topic: z.string().trim().max(200).optional(),
});
export type OpenSessionInput = z.infer<typeof openSessionSchema>;

export const ATTENDANCE_STATUSES = ["hadir", "izin", "sakit", "alpha"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const manualStatusSchema = z.object({
  sessionId: z.uuid(),
  studentId: z.uuid(),
  status: z.enum(ATTENDANCE_STATUSES),
  note: z.string().trim().max(500).optional(),
});

export type SessionPhase = "open" | "expired" | "closed";

/** open = check-in diterima; expired = waktu habis tapi belum ditutup (rekap alpha belum dibuat). */
export function sessionPhase(
  s: { expires_at: string; closed_at: string | null },
  nowMs: number,
): SessionPhase {
  if (s.closed_at) return "closed";
  return new Date(s.expires_at).getTime() > nowMs ? "open" : "expired";
}

/** Pertemuan berikutnya yang belum pernah dibuka (default dialog "Buka absensi"). */
export function nextMeeting(opened: readonly number[]): number {
  for (let m = 1; m <= 16; m++) if (!opened.includes(m)) return m;
  return 16;
}

export const STATUS_SHORT: Record<AttendanceStatus, string> = {
  hadir: "H",
  izin: "I",
  sakit: "S",
  alpha: "A",
};
