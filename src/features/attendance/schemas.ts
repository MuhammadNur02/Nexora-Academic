import { z } from "zod";

/** Alfabet token absensi (tanpa 0/O/1/I) — sama dengan `generate_attendance_token()`. */
export const TOKEN_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Pola input-otp: huruf kecil diterima saat mengetik (di-uppercase setelahnya). */
export const TOKEN_PATTERN = "^[A-HJ-NP-Za-hj-np-z2-9]+$";

export const checkInSchema = z.object({
  token: z
    .string()
    .trim()
    .toUpperCase()
    .pipe(
      z.string().regex(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/, { error: "Kode terdiri dari 6 karakter" }),
    ),
  method: z.enum(["token", "qr"]),
});
export type CheckInInput = z.infer<typeof checkInSchema>;

/**
 * Ambil token dari hasil scan QR: URL `…/check-in?token=ABC123` atau teks token mentah.
 * Mengembalikan null bila tidak berisi token yang valid.
 */
export function parseTokenFromScan(raw: string): string | null {
  const text = raw.trim();
  let candidate = text;
  try {
    const url = new URL(text);
    candidate = url.searchParams.get("token") ?? "";
  } catch {
    // bukan URL → anggap token mentah
  }
  const token = candidate.trim().toUpperCase();
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(token) ? token : null;
}
