import { formatInTimeZone } from "date-fns-tz";

import { siteConfig } from "@/config/site";
import type { Enums } from "@/types/database.types";

export type DayOfWeek = Enums<"day_of_week">;

export const DAYS: readonly DayOfWeek[] = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"];

export const dayLabel: Record<DayOfWeek, string> = {
  senin: "Senin",
  selasa: "Selasa",
  rabu: "Rabu",
  kamis: "Kamis",
  jumat: "Jumat",
  sabtu: "Sabtu",
};

/** Hari ini dalam WIB; `null` bila Minggu (tidak ada perkuliahan). */
export function todayDay(now: Date = new Date()): DayOfWeek | null {
  const iso = Number(formatInTimeZone(now, siteConfig.timeZone, "i")); // 1 = Senin … 7 = Minggu
  return DAYS[iso - 1] ?? null;
}

/** Jam sekarang (WIB) sebagai "HH:mm:ss", sebanding dengan kolom `time` Postgres. */
export function nowTimeWib(now: Date = new Date()): string {
  return formatInTimeZone(now, siteConfig.timeZone, "HH:mm:ss");
}

/** Minggu perkuliahan ke-n (1–16) dari tanggal mulai periode; null bila belum mulai / tanggal tidak valid. */
export function semesterWeek(startDate: string, nowMs: number, totalWeeks = 16): number | null {
  const start = Date.parse(`${startDate}T00:00:00+07:00`);
  if (Number.isNaN(start) || nowMs < start) return null;
  return Math.min(totalWeeks, Math.floor((nowMs - start) / (7 * 86_400_000)) + 1);
}

/**
 * Id kelas yang berlangsung berikutnya dalam pekan (berputar ke pekan depan bila semua sudah lewat).
 * `isoWeekday` 1 = Senin … 7 = Minggu; `nowTime` "HH:mm:ss" WIB. Kelas yang sedang berlangsung dihitung "berikutnya".
 */
export function nextClassId(
  classes: readonly { id: string; day: DayOfWeek; startTime: string; endTime: string }[],
  isoWeekday: number,
  nowTime: string,
): string | null {
  const toMin = (t: string) => {
    const [h = "0", m = "0"] = t.split(":");
    return Number(h) * 60 + Number(m);
  };
  const nowMin = (isoWeekday - 1) * 1440 + toMin(nowTime);
  const WEEK = 7 * 1440;
  let best: { id: string; wait: number } | null = null;
  for (const c of classes) {
    const dayIdx = DAYS.indexOf(c.day);
    if (dayIdx < 0) continue;
    const start = dayIdx * 1440 + toMin(c.startTime);
    const end = dayIdx * 1440 + toMin(c.endTime);
    const wait = nowMin < end && nowMin >= start ? 0 : (start - nowMin + WEEK) % WEEK;
    if (!best || wait < best.wait) best = { id: c.id, wait };
  }
  return best?.id ?? null;
}

/**
 * Label jadwal pertemuan berikutnya relatif terhadap sekarang (WIB), mis. "Hari ini · 07.30",
 * "Besok · 07.30", "Kamis · 07.30", atau "Senin depan · 07.30" bila jatuh di pekan berikutnya.
 * Kelas hari ini yang belum selesai dihitung "Hari ini".
 */
export function nextSessionLabel(
  schedule: { day: DayOfWeek; startTime: string; endTime: string },
  nowMs: number,
): string {
  const now = new Date(nowMs);
  const iso = Number(formatInTimeZone(now, siteConfig.timeZone, "i")); // 1 = Senin … 7 = Minggu
  const nowTime = nowTimeWib(now);
  const target = DAYS.indexOf(schedule.day) + 1;
  let wait = (target - iso + 7) % 7;
  if (wait === 0 && nowTime >= schedule.endTime) wait = 7;
  const [h = "00", m = "00"] = schedule.startTime.split(":");
  const clock = `${h.padStart(2, "0")}.${m.padStart(2, "0")}`;
  const day =
    wait === 0
      ? "Hari ini"
      : wait === 1
        ? "Besok"
        : iso + wait > 7
          ? `${dayLabel[schedule.day]} depan`
          : dayLabel[schedule.day];
  return `${day} · ${clock}`;
}
