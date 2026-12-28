/** Kolom `time` Postgres ("08:00:00") dibandingkan sebagai string HH:mm:ss (WIB). */
export function isOngoing(startTime: string, endTime: string, nowTime: string): boolean {
  return startTime <= nowTime && nowTime < endTime;
}

/** Kelas hari ini: sudah selesai / sedang berlangsung / akan datang. */
export function classPhase(
  startTime: string,
  endTime: string,
  nowTime: string,
): "done" | "ongoing" | "upcoming" {
  if (nowTime >= endTime) return "done";
  return isOngoing(startTime, endTime, nowTime) ? "ongoing" : "upcoming";
}

export type AttendanceInput = { classId: string; label: string; percent: number | null };

/**
 * FR-DSM-07 — rata-rata kehadiran semester berjalan (hanya kelas yang sudah punya sesi selesai)
 * + daftar mata kuliah di bawah ambang.
 */
export function attendanceSummary(classes: AttendanceInput[], minPercent: number) {
  const measured = classes.filter((c): c is AttendanceInput & { percent: number } => c.percent != null);
  const average = measured.length
    ? Math.round(measured.reduce((s, c) => s + c.percent, 0) / measured.length)
    : null;
  const low = measured.filter((c) => c.percent < minPercent).sort((a, b) => a.percent - b.percent);
  return { average, low, measuredCount: measured.length };
}

/** FR-DSM-03 — progres SKS lulus terhadap total kurikulum (dibatasi 0–100%). */
export function creditProgress(passed: number, total: number) {
  const safeTotal = total > 0 ? total : 144;
  const pct = Math.min(Math.max(passed / safeTotal, 0), 1);
  return { passed, total: safeTotal, ratio: pct, remaining: Math.max(safeTotal - passed, 0) };
}

const DAY_ORDER = ["senin", "selasa", "rabu", "kamis", "jumat", "sabtu"] as const;
type Day = (typeof DAY_ORDER)[number];
const DAY_MS = 86_400_000;

function addDays(isoDate: string, n: number): string {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d) + n * DAY_MS).toISOString().slice(0, 10);
}

export type WeekDay = { day: Day; date: string; dayNum: number; isToday: boolean };

/**
 * Hari kuliah Senin–Sabtu pekan ini (WIB). `todayIso` = tanggal WIB "yyyy-MM-dd", `isoWeekday`
 * 1 = Senin … 7 = Minggu. Pada hari Minggu yang ditampilkan pekan berikutnya.
 */
export function weekDays(todayIso: string, isoWeekday: number): WeekDay[] {
  const monday = isoWeekday === 7 ? addDays(todayIso, 1) : addDays(todayIso, -(isoWeekday - 1));
  return DAY_ORDER.map((day, i) => {
    const date = addDays(monday, i);
    return { day, date, dayNum: Number(date.slice(8, 10)), isToday: date === todayIso };
  });
}

/**
 * Pertemuan berikutnya setelah hari ini (maks. `limit`), urut tanggal lalu jam mulai. Kelas yang
 * harinya sudah lewat / hari ini dijadwalkan ke pekan depan.
 */
export function upcomingClasses<T extends { id: string; day: Day; start_time: string }>(
  classes: T[],
  week: WeekDay[],
  limit = 3,
): (T & { date: string; nextWeek: boolean })[] {
  const todayIdx = week.findIndex((d) => d.isToday);
  return classes
    .map((c) => {
      const k = DAY_ORDER.indexOf(c.day);
      const base = week[k]?.date ?? week[0]?.date ?? "";
      const nextWeek = k <= todayIdx;
      return { ...c, date: nextWeek ? addDays(base, 7) : base, nextWeek };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time))
    .slice(0, limit);
}
