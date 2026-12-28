import {
  isAuthRetryableFetchError,
  isAuthSessionMissingError,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

/** Server Auth tidak bisa dihubungi / timeout — BUKAN berarti pengguna belum masuk. */
export class AuthUnavailableError extends Error {
  constructor() {
    super("Layanan autentikasi sedang sibuk. Coba muat ulang sebentar lagi.");
    this.name = "AuthUnavailableError";
  }
}

/**
 * getUser() yang membedakan "tidak ada sesi" (null) dari gangguan server Auth (dicoba ulang sekali,
 * lalu AuthUnavailableError). Tanpa ini, timeout Auth membuat pengguna terlempar ke /login → dashboard.
 */
export async function getUserResilient(supabase: SupabaseClient<Database>): Promise<User | null> {
  for (let attempt = 0; ; attempt++) {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (user) return user;
    if (!error || isAuthSessionMissingError(error)) return null;
    const transient = isAuthRetryableFetchError(error) || (error.status ?? 0) >= 500;
    if (!transient) return null; // token tidak sah/kedaluwarsa → memang belum masuk
    if (attempt >= 1) throw new AuthUnavailableError();
    await new Promise((r) => setTimeout(r, 500));
  }
}
