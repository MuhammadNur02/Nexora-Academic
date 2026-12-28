import { z } from "zod";

export type CalendarCategory = "akademik" | "ujian" | "libur";

export const categoryLabel: Record<CalendarCategory, string> = {
  akademik: "Akademik",
  ujian: "Ujian",
  libur: "Libur",
};

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const WEEKDAYS_SHORT = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export type YearMonth = { year: number; month: number }; // month 1..12

const pad = (n: number) => String(n).padStart(2, "0");

/** Tanggal WIB "YYYY-MM-DD" dari epoch ms. */
export function wibDate(ms: number): string {
  return new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);
}

/** "?bulan=2027-02" → {2027, 2}; tidak valid → bulan berjalan (WIB). */
export function parseMonth(param: unknown, nowMs: number): YearMonth {
  if (typeof param === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(param)) {
    const year = Number(param.slice(0, 4));
    if (year >= 2000 && year <= 2100) return { year, month: Number(param.slice(5, 7)) };
  }
  const today = wibDate(nowMs);
  return { year: Number(today.slice(0, 4)), month: Number(today.slice(5, 7)) };
}

export function monthKey({ year, month }: YearMonth): string {
  return `${year}-${pad(month)}`;
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const idx = year * 12 + (month - 1) + delta;
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 };
}

export type GridDay = { date: string; day: number; inMonth: boolean };

/** Grid bulan dimulai Senin; 5–6 minggu × 7 hari. */
export function buildMonthGrid({ year, month }: YearMonth): GridDay[][] {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const lead = (first.getUTCDay() + 6) % 7; // Senin = 0
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const total = Math.ceil((lead + daysInMonth) / 7) * 7;
  const weeks: GridDay[][] = [];
  for (let w = 0; w < total / 7; w++) {
    const week: GridDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.UTC(year, month - 1, 1 - lead + w * 7 + i));
      week.push({
        date: d.toISOString().slice(0, 10),
        day: d.getUTCDate(),
        inMonth: d.getUTCMonth() === month - 1,
      });
    }
    weeks.push(week);
  }
  return weeks;
}

/** Rentang tanggal grid (inklusif) untuk query. */
export function gridRange(weeks: GridDay[][]): { from: string; to: string } {
  const days = weeks.flat();
  return { from: days[0]?.date ?? "", to: days.at(-1)?.date ?? "" };
}

export type AgendaItem = {
  id: string;
  title: string;
  kind: "event" | "tugas" | "kuis" | "perwalian";
  category?: CalendarCategory;
  startsOn: string;
  endsOn: string;
  href?: string;
  meta?: string;
};

export function itemsOnDay(items: AgendaItem[], date: string): AgendaItem[] {
  return items.filter((i) => i.startsOn <= date && date <= i.endsOn);
}

export const eventSchema = z
  .object({
    title: z.string().trim().min(3, { error: "Judul minimal 3 karakter" }).max(200),
    description: z.string().trim().max(2000).default(""),
    category: z.enum(["akademik", "ujian", "libur"], { error: "Pilih kategori" }),
    startsOn: z.iso.date({ error: "Tanggal mulai tidak valid" }),
    endsOn: z.iso.date({ error: "Tanggal selesai tidak valid" }),
  })
  .refine((v) => v.endsOn >= v.startsOn, {
    path: ["endsOn"],
    error: "Tanggal selesai tidak boleh sebelum mulai",
  });
