import { z } from "zod";

/** Normalkan dulu (trim + lowercase), baru validasi format email. */
const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Masukkan email yang valid" }));

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(8, { error: "Password minimal 8 karakter" }).max(128),
  next: z.string().optional(),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const switchRoleSchema = z.object({
  role: z.enum(["mahasiswa", "dosen", "admin"]),
});
export type SwitchRoleInput = z.infer<typeof switchRoleSchema>;

/** Hanya path internal yang diizinkan sebagai tujuan redirect (cegah open redirect). */
export function safeNextPath(next: string | undefined | null): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return null;
  if (next.startsWith("/login")) return null;
  return next;
}

export const forgotPasswordSchema = z.object({
  email: emailField,
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, { error: "Password minimal 8 karakter" })
      .max(128)
      .regex(/[A-Za-z]/, { error: "Password harus mengandung huruf" })
      .regex(/\d/, { error: "Password harus mengandung angka" }),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { error: "Konfirmasi password tidak sama", path: ["confirm"] });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
