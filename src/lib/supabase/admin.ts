import "server-only";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/config/env";
import { serverEnv } from "@/config/env.server";
import type { Database } from "@/types/database.types";

/**
 * Service role client — MELEWATI RLS. Hanya untuk fitur admin (buat akun, import CSV)
 * dan skrip seed. Impor dibatasi ESLint ke src/features/admin/** (Agent.md §2, §7.1).
 */
export function createAdminClient() {
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
