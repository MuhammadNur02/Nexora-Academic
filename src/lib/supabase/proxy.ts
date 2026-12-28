import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { env } from "@/config/env";
import type { Database } from "@/types/database.types";

/**
 * Menyegarkan sesi Supabase di setiap request (dipanggil dari src/proxy.ts) dan
 * mengembalikan response + klaim user (bila ada). Klaim diverifikasi lewat getClaims().
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (list, headers) => {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          // Header anti-cache agar token sesi tidak pernah di-cache CDN
          Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    },
  );

  // Jangan menaruh logika di antara createServerClient dan getClaims (rekomendasi @supabase/ssr).
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims ?? null;

  return { response, supabase, userId: typeof claims?.sub === "string" ? claims.sub : null };
}
