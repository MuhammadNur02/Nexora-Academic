import "server-only";

import { z } from "zod";

/** Env rahasia — hanya boleh diimpor dari kode server. */
const serverSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  DEMO_MAHASISWA_EMAIL: z.email().default("mahasiswa.demo@nexora.ac.id"),
  DEMO_DOSEN_EMAIL: z.email().default("dosen.demo@nexora.ac.id"),
  DEMO_ADMIN_EMAIL: z.email().default("admin.demo@nexora.ac.id"),
  DEMO_PASSWORD: z.string().optional(),
});

let cached: z.infer<typeof serverSchema> | undefined;

/** Divalidasi saat pertama dipakai agar build tidak gagal di lingkungan tanpa secret. */
export function serverEnv() {
  if (cached) return cached;
  const parsed = serverSchema.safeParse({
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
    DEMO_MAHASISWA_EMAIL: process.env.DEMO_MAHASISWA_EMAIL || undefined,
    DEMO_DOSEN_EMAIL: process.env.DEMO_DOSEN_EMAIL || undefined,
    DEMO_ADMIN_EMAIL: process.env.DEMO_ADMIN_EMAIL || undefined,
    DEMO_PASSWORD: process.env.DEMO_PASSWORD || undefined,
  });
  if (!parsed.success) {
    throw new Error(`Env server tidak valid:\n${z.prettifyError(parsed.error)}`);
  }
  cached = parsed.data;
  return cached;
}
