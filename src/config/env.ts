import { z } from "zod";

/**
 * Env publik (boleh sampai ke browser). Setiap key HARUS dirujuk secara literal
 * (`process.env.NEXT_PUBLIC_X`) agar di-inline oleh Next.js saat build.
 */
const clientSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Nexora Academic"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_DEMO_MODE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  /** Kunci publik VAPID untuk Web Push (opsional; tanpa ini opsi push disembunyikan). */
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(20).optional(),
});

const parsed = clientSchema.safeParse({
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME || undefined,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL || undefined,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE || undefined,
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || undefined,
});

if (!parsed.success) {
  throw new Error(
    `Konfigurasi env tidak valid. Salin .env.example ke .env.local lalu isi nilainya.\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
