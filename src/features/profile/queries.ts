import "server-only";

import type { CurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Data halaman profil (RLS self_read; dosen wali via read_lecturers). */
export async function getProfileDetail(profile: CurrentProfile) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("phone, entry_year, advisor_id, study_programs(name, degree, faculties(name))")
    .eq("id", profile.id)
    .single();
  if (error) throw error;

  // Relasi self-reference (advisor_id → profiles) diambil terpisah agar tipenya jelas
  const [advisorRes, privateRes, prefsRes, sessionsRes] = await Promise.all([
    data.advisor_id
      ? supabase.from("profiles").select("full_name, nidn").eq("id", data.advisor_id).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("profile_private")
      .select("nik, religion, gender, birth_place, birth_date")
      .eq("user_id", profile.id)
      .maybeSingle(),
    supabase
      .from("notification_preferences")
      .select("disabled, email_enabled")
      .eq("user_id", profile.id)
      .maybeSingle(),
    supabase.rpc("my_sessions"),
  ]);
  for (const r of [advisorRes, privateRes, prefsRes, sessionsRes]) if (r.error) throw r.error;
  const advisor = advisorRes.data;

  return {
    phone: data.phone,
    entryYear: data.entry_year,
    advisor,
    studyProgram: data.study_programs ? `${data.study_programs.degree} ${data.study_programs.name}` : null,
    faculty: data.study_programs?.faculties?.name ?? null,
    private: privateRes.data,
    disabledNotifications: prefsRes.data?.disabled ?? [],
    emailNotifications: prefsRes.data?.email_enabled ?? true,
    sessions: (sessionsRes.data ?? []).map((s) => ({
      id: s.id,
      createdAt: s.created_at,
      lastActiveAt: s.last_active_at,
      userAgent: s.user_agent,
      ip: s.ip,
      aal: s.aal,
      isCurrent: s.is_current,
    })),
  };
}
