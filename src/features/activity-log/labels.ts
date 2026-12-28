import type { BadgeTone } from "@/components/shared/status-badge";

export const LOG_CATEGORIES = {
  krs: { label: "KRS", prefixes: ["krs."] },
  nilai: { label: "Nilai", prefixes: ["grade."] },
  absensi: { label: "Absensi", prefixes: ["attendance."] },
  pengguna: { label: "Pengguna", prefixes: ["user."] },
  akademik: { label: "Pengaturan", prefixes: ["period.", "settings."] },
  edom: { label: "EDOM", prefixes: ["edom."] },
  legalisir: { label: "Legalisir", prefixes: ["legalization."] },
} as const;
export type LogCategory = keyof typeof LOG_CATEGORIES;
export const LOG_CATEGORY_KEYS = Object.keys(LOG_CATEGORIES) as LogCategory[];

type Payload = Record<string, unknown> | null;

const ATTENDANCE: Record<string, string> = {
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  alpha: "Alpa",
};

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v : typeof v === "number" ? String(v) : null;
}

/** Label manusiawi untuk satu baris audit_logs. Aksi tak dikenal tetap ditampilkan apa adanya. */
export function describeLog(
  action: string,
  payload: Payload,
): { label: string; detail: string | null; tone: BadgeTone } {
  const p = payload ?? {};
  switch (action) {
    case "krs.approve":
      return { label: "KRS disetujui", detail: str(p.note), tone: "success" };
    case "krs.reject":
      return { label: "KRS ditolak", detail: str(p.note), tone: "danger" };
    case "grade.finalize":
      return {
        label: "Nilai difinalkan",
        detail: str(p.letter) ? `Nilai akhir ${str(p.total) ?? "–"} (${str(p.letter)})` : null,
        tone: "navy",
      };
    case "grade.override":
      return {
        label: "Nilai diubah setelah final",
        detail: `${str(p.old) ?? "–"} → ${str(p.new) ?? "–"}`,
        tone: "warning",
      };
    case "grade.override_reset":
      return { label: "Perubahan nilai dibatalkan", detail: null, tone: "neutral" };
    case "attendance.manual": {
      const from = str(p.from);
      const to = str(p.to);
      return {
        label: "Absensi diubah manual",
        detail: `${from ? (ATTENDANCE[from] ?? from) : "Belum tercatat"} → ${to ? (ATTENDANCE[to] ?? to) : "Dihapus"}${str(p.note) ? ` · ${str(p.note)}` : ""}`,
        tone: "info",
      };
    }
    case "user.create":
      return {
        label: "Akun dibuat",
        detail: [str(p.email), str(p.role)].filter(Boolean).join(" · ") || null,
        tone: "success",
      };
    case "user.import":
      return {
        label: "Impor akun massal",
        detail: `${str(p.created) ?? 0} berhasil, ${str(p.failed) ?? 0} gagal`,
        tone: "success",
      };
    case "period.activate":
      return { label: "Periode diaktifkan", detail: null, tone: "gold" };
    case "settings.grade_scale":
      return {
        label: "Skala nilai diubah",
        detail: str(p.recomputed) ? `${str(p.recomputed)} nilai berjalan dihitung ulang` : null,
        tone: "gold",
      };
    case "settings.academic_rules":
      return { label: "Aturan akademik diubah", detail: "Batas SKS & pengaturan umum", tone: "gold" };
    case "edom.open":
      return { label: "EDOM dibuka", detail: null, tone: "info" };
    case "edom.close":
      return { label: "EDOM ditutup", detail: null, tone: "neutral" };
  }
  if (action.startsWith("legalization.")) {
    const to = action.slice("legalization.".length);
    return {
      label: `Legalisir: ${to.charAt(0).toUpperCase()}${to.slice(1)}`,
      detail: str(p.note),
      tone: to === "ditolak" ? "danger" : to === "siap" || to === "diambil" ? "success" : "info",
    };
  }
  return { label: action, detail: null, tone: "neutral" };
}

export const ROLE_LABEL: Record<string, string> = { mahasiswa: "Mahasiswa", dosen: "Dosen", admin: "Admin" };
