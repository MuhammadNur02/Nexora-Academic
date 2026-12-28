import { z } from "zod";

export const reviewKrsSchema = z
  .object({
    krsId: z.uuid(),
    approve: z.boolean(),
    note: z.string().trim().max(1000).optional(),
  })
  .refine((v) => v.approve || (v.note?.length ?? 0) >= 10, {
    error: "Catatan penolakan minimal 10 karakter",
    path: ["note"],
  });

export const bulkApproveSchema = z.object({ krsIds: z.array(z.uuid()).min(1).max(50) });

export const ADVISEE_FILTERS = ["semua", "submitted", "approved", "rejected", "draft", "belum"] as const;
export type AdviseeFilter = (typeof ADVISEE_FILTERS)[number];

export function parseAdviseeFilter(v: string | string[] | undefined): AdviseeFilter {
  const s = Array.isArray(v) ? v[0] : v;
  return ADVISEE_FILTERS.find((f) => f === s) ?? "semua";
}

/** Jadwal perwalian: tanggal + jam lokal WIB (input date/time) → timestamptz. */
export const advisingSessionSchema = z.object({
  studentId: z.union([z.uuid(), z.literal("")]),
  date: z.iso.date("Pilih tanggal"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pilih jam"),
  durationMinutes: z.coerce.number().int().min(10, "Minimal 10 menit").max(240, "Maksimal 240 menit"),
  location: z.string().trim().min(2, "Isi lokasi atau tautan rapat").max(200, "Maksimal 200 karakter"),
  note: z.string().trim().max(500, "Maksimal 500 karakter"),
});

export const deleteAdvisingSessionSchema = z.object({ id: z.uuid() });

/** "2026-12-30" + "13:00" (WIB) → ISO dengan offset +07:00. */
export function wibDateTimeToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00+07:00`).toISOString();
}
