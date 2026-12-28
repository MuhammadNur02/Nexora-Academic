import { formatInTimeZone } from "date-fns-tz";
import { id } from "date-fns/locale";

export const TIME_ZONE = "Asia/Jakarta";

type DateInput = Date | string | number;

/** "25 Des 2026, 08.00" (WIB) */
export function formatDateTime(value: DateInput): string {
  return formatInTimeZone(value, TIME_ZONE, "d MMM yyyy, HH.mm", { locale: id });
}

/** "25 Des 2026" (WIB) */
export function formatDate(value: DateInput): string {
  return formatInTimeZone(value, TIME_ZONE, "d MMM yyyy", { locale: id });
}

/** "08.00" (WIB) — untuk Date/ISO. */
export function formatTime(value: DateInput): string {
  return formatInTimeZone(value, TIME_ZONE, "HH.mm", { locale: id });
}

/** Kolom Postgres `time` ("08:00:00") → "08.00". */
export function formatClock(time: string): string {
  const [h = "00", m = "00"] = time.split(":");
  return `${h.padStart(2, "0")}.${m.padStart(2, "0")}`;
}

const numberFmt = new Intl.NumberFormat("id-ID");
const gpaFmt = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1234 → "1.234" */
export function formatNumber(value: number): string {
  return numberFmt.format(value);
}

/** 3.666 → "3,67"; null → "–" */
export function formatGpa(value: number | null | undefined): string {
  return value == null ? "–" : gpaFmt.format(value);
}

/** 0.873 → "87%" */
export function formatPercent(ratio: number, fractionDigits = 0): string {
  return new Intl.NumberFormat("id-ID", {
    style: "percent",
    maximumFractionDigits: fractionDigits,
  }).format(ratio);
}

/** Ukuran file → "2,4 MB" */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"] as const;
  let size = bytes / 1024;
  let unit: (typeof units)[number] = "KB";
  for (const u of units) {
    unit = u;
    if (size < 1024 || u === "GB") break;
    size /= 1024;
  }
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(size)} ${unit}`;
}

/** Jarak relatif ke tenggat: "3 hari lagi", "2 jam lagi", "lewat 1 hari". */
export function formatDueRelative(due: DateInput, now: DateInput = new Date()): string {
  const diffMs = new Date(due).getTime() - new Date(now).getTime();
  const abs = Math.abs(diffMs);
  const minutes = Math.round(abs / 60_000);
  const hours = Math.round(abs / 3_600_000);
  const days = Math.round(abs / 86_400_000);
  const text = minutes < 60 ? `${Math.max(minutes, 1)} menit` : hours < 24 ? `${hours} jam` : `${days} hari`;
  return diffMs >= 0 ? `${text} lagi` : `lewat ${text}`;
}

/** Salam sesuai jam WIB. */
export function greeting(now: DateInput = new Date()): string {
  const h = Number(formatInTimeZone(now, TIME_ZONE, "H"));
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
}

/** "Sabtu, 26 Desember 2026" (WIB) — default hari ini. */
export function formatLongDate(value: DateInput = new Date()): string {
  return formatInTimeZone(value, TIME_ZONE, "EEEE, d MMMM yyyy", { locale: id });
}
