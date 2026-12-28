import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { env } from "@/config/env";
import type { Database } from "@/types/database.types";

/**
 * Supabase client untuk Server Component, Server Action, dan Route Handler.
 * Membaca cookies() → dengan Cache Components, pemanggil WAJIB berada di dalam <Suspense>
 * (atau di Server Action / Route Handler). Buat client baru per request.
 */
export async function createClient() {
  const cookieStore = await cookies();
  // supabase-js memanggil Date.now() (cek kedaluwarsa sesi). Dengan partialPrefetching, prerender
  // runtime melarang waktu sinkron → tunda ke request sungguhan.
  await connection();
  return createServerClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Dipanggil dari Server Component (cookies read-only). Aman diabaikan:
          // src/proxy.ts yang menyegarkan sesi dan menulis cookie.
        }
      },
    },
  });
}

export type ServerSupabase = Awaited<ReturnType<typeof createClient>>;
