import type { DayOfWeek } from "@/lib/schedule";

/** Slot jadwal minimal untuk validasi KRS di client (pratinjau; validasi final di `validate_krs`). */
export type KrsSlot = {
  classId: string;
  courseId: string;
  courseName: string;
  credits: number;
  day: DayOfWeek;
  /** "HH:mm:ss" (kolom Postgres `time`) */
  startTime: string;
  endTime: string;
};

export type ClashPair = { a: KrsSlot; b: KrsSlot; kind: "schedule" | "duplicate" };

/** Dua slot bentrok bila hari sama dan rentang waktunya beririsan (batas bersentuhan = tidak bentrok). */
export function slotsOverlap(a: Pick<KrsSlot, "day" | "startTime" | "endTime">, b: typeof a): boolean {
  return a.day === b.day && a.startTime < b.endTime && b.startTime < a.endTime;
}

/** Semua pasangan bentrok jadwal atau MK yang sama diambil lebih dari satu kelas. */
export function detectScheduleClash(slots: readonly KrsSlot[]): ClashPair[] {
  const pairs: ClashPair[] = [];
  for (let i = 0; i < slots.length; i++) {
    for (let j = i + 1; j < slots.length; j++) {
      const a = slots[i];
      const b = slots[j];
      if (!a || !b) continue;
      if (a.courseId === b.courseId) pairs.push({ a, b, kind: "duplicate" });
      else if (slotsOverlap(a, b)) pairs.push({ a, b, kind: "schedule" });
    }
  }
  return pairs;
}

/** Set classId yang terlibat bentrok — untuk penanda merah di UI. */
export function clashingClassIds(pairs: readonly ClashPair[]): Set<string> {
  return new Set(pairs.flatMap((p) => [p.a.classId, p.b.classId]));
}

export type CreditCheck = { total: number; max: number; remaining: number; exceeded: boolean };

export function checkCreditLimit(slots: readonly Pick<KrsSlot, "credits">[], max: number): CreditCheck {
  const total = slots.reduce((sum, s) => sum + s.credits, 0);
  return { total, max, remaining: max - total, exceeded: total > max };
}

/** Pesan error `submit_krs` digabung dengan "; " → pecah per butir. */
export function splitServerErrors(message: string): string[] {
  return message
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}
