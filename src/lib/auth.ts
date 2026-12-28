import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { roleHome, type UserRole } from "@/config/nav";
import { getUserResilient } from "@/lib/supabase/get-user";
import { isMfaPending } from "@/lib/supabase/mfa";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database.types";

export type CurrentProfile = Pick<
  Tables<"profiles">,
  | "id"
  | "role"
  | "full_name"
  | "nickname"
  | "email"
  | "nim"
  | "nidn"
  | "avatar_url"
  | "study_program_id"
  | "current_semester"
> & { study_program_name: string | null };

/**
 * Profil user yang sedang login (Data Access Layer). Didedup per request dengan React cache().
 * Sengaja TIDAK memakai 'use cache: private': di dev, hasil lama bisa tersaji setelah
 * Role Switcher berganti akun. Membaca cookies → pemanggil harus di dalam <Suspense>.
 */
export const getCurrentProfile = cache(async (): Promise<CurrentProfile | null> => {
  const supabase = await createClient();
  // Gangguan Auth → lempar (error boundary "coba lagi"), bukan diperlakukan sebagai belum masuk
  const user = await getUserResilient(supabase);
  if (!user) return null;
  // Akun ber-2FA yang baru memasukkan kata sandi (AAL1): wajib verifikasi kode dulu
  if (await isMfaPending(supabase, user)) redirect("/verifikasi-2fa");

  const { data } = await supabase
    .from("profiles")
    .select(
      "id, role, full_name, nickname, email, nim, nidn, avatar_url, study_program_id, current_semester, study_programs(name)",
    )
    .eq("id", user.id)
    .single();
  if (!data) return null;

  const { study_programs, ...rest } = data;
  return { ...rest, study_program_name: study_programs?.name ?? null };
});

export async function requireProfile(): Promise<CurrentProfile> {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  return profile;
}

/** Redirect ke dashboard sendiri bila peran tidak cocok. */
export async function requireRole(role: UserRole | UserRole[]): Promise<CurrentProfile> {
  const profile = await requireProfile();
  const allowed = Array.isArray(role) ? role : [role];
  if (!allowed.includes(profile.role)) redirect(`${roleHome[profile.role]}?akses=ditolak`);
  return profile;
}
