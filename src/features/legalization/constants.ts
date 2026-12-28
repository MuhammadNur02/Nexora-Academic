import type { Database } from "@/types/database.types";

export type LegalizationStatus = Database["public"]["Enums"]["legalization_status"];

export const LEGALIZATION_STATUSES = [
  "diajukan",
  "diproses",
  "siap",
  "selesai",
  "ditolak",
] as const satisfies readonly LegalizationStatus[];

/** Label + nada pil status (selalu bersama teks, bukan warna saja). */
export const LEGALIZATION_STATUS: Record<LegalizationStatus, { label: string; tone: string; hint: string }> =
  {
    diajukan: { label: "Diajukan", tone: "bg-muted text-muted-foreground", hint: "Menunggu diperiksa BAAK" },
    diproses: { label: "Diproses", tone: "bg-info-soft text-info", hint: "Sedang dicetak & ditandatangani" },
    siap: { label: "Siap diambil", tone: "bg-brand-soft text-brand", hint: "Ambil di loket BAAK dengan KTM" },
    selesai: { label: "Selesai", tone: "bg-success-soft text-success", hint: "Sudah diambil" },
    ditolak: { label: "Ditolak", tone: "bg-danger-soft text-destructive", hint: "Lihat catatan BAAK" },
  };

/** Permohonan aktif: dibatasi trigger DB maksimal 3 per mahasiswa. */
export const ACTIVE_STATUSES: readonly LegalizationStatus[] = ["diajukan", "diproses", "siap"];
export const MAX_ACTIVE_REQUESTS = 3;
