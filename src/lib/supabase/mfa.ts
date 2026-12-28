import type { SupabaseClient, User } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

/** Klaim `aal` dari access token (sudah divalidasi lewat getUser() pada request yang sama). */
function tokenAal(token: string | undefined): string | null {
  const payload = token?.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as { aal?: unknown };
    return typeof json.aal === "string" ? json.aal : null;
  } catch {
    return null;
  }
}

/**
 * True bila akun punya faktor 2FA terverifikasi tetapi sesi ini baru AAL1 (baru kata sandi).
 * `user` harus berasal dari getUser()/signIn (daftar faktor segar dari server Auth).
 */
export async function isMfaPending(supabase: SupabaseClient<Database>, user: User): Promise<boolean> {
  if (!(user.factors ?? []).some((f) => f.status === "verified")) return false;
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return tokenAal(session?.access_token) !== "aal2";
}
