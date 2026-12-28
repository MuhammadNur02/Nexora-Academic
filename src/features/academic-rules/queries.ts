import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/** Default bila tabel pengaturan belum terbaca (mis. migrasi belum dijalankan). */
const FALLBACK = { defaultMaxCredits: 20, examMinAttendance: 75, edomMinResponses: 3 };

/** Skala nilai, batas SKS per IPS, dan pengaturan umum (RLS: semua pengguna login boleh baca). */
export const getAcademicRules = cache(async () => {
  const supabase = await createClient();
  const [scale, limits, settings] = await Promise.all([
    supabase.from("grade_scale").select("letter, min_score, point").order("min_score", { ascending: false }),
    supabase.from("credit_limits").select("min_ips, max_credits").order("min_ips", { ascending: false }),
    supabase
      .from("academic_settings")
      .select("default_max_credits, exam_min_attendance, edom_min_responses, updated_at")
      .maybeSingle(),
  ]);
  if (scale.error) throw scale.error;
  if (limits.error) throw limits.error;
  if (settings.error) throw settings.error;
  const s = settings.data;
  return {
    scale: scale.data.map((r) => ({
      letter: r.letter,
      minScore: Number(r.min_score),
      point: Number(r.point),
    })),
    limits: limits.data.map((r) => ({ minIps: Number(r.min_ips), maxCredits: r.max_credits })),
    settings: s
      ? {
          defaultMaxCredits: s.default_max_credits,
          examMinAttendance: s.exam_min_attendance,
          edomMinResponses: s.edom_min_responses,
          updatedAt: s.updated_at as string | null,
        }
      : { ...FALLBACK, updatedAt: null },
  };
});

export type AcademicRules = Awaited<ReturnType<typeof getAcademicRules>>;

/** Minimal kehadiran (%) untuk ikut UAS — dibaca dari pengaturan BAAK. */
export async function getExamMinAttendance(): Promise<number> {
  return (await getAcademicRules()).settings.examMinAttendance;
}
