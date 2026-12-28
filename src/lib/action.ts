import "server-only";

import { z } from "zod";

import type { UserRole } from "@/config/nav";
import { mapPostgrestError, UserFacingError } from "@/lib/errors";
import { AuthUnavailableError, getUserResilient } from "@/lib/supabase/get-user";
import { isMfaPending } from "@/lib/supabase/mfa";
import { createClient, type ServerSupabase } from "@/lib/supabase/server";

export type ActionResult<T = void> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

type ActionContext = { supabase: ServerSupabase; userId: string; role: UserRole };

/**
 * Wrapper Server Action (Agent.md §3): validasi Zod → verifikasi sesi → cek peran → handler.
 * Tidak pernah melempar error ke client; selalu mengembalikan ActionResult.
 */
export function createAction<S extends z.ZodType, T>(opts: {
  schema: S;
  roles?: UserRole[];
  handler: (input: z.infer<S>, ctx: ActionContext) => Promise<T>;
}) {
  return async (raw: unknown): Promise<ActionResult<T>> => {
    const parsed = opts.schema.safeParse(raw);
    if (!parsed.success) {
      return {
        ok: false,
        error: "Data tidak valid",
        fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
      };
    }

    const supabase = await createClient();
    let user;
    try {
      user = await getUserResilient(supabase);
    } catch (e) {
      if (e instanceof AuthUnavailableError) return { ok: false, error: e.message };
      throw e;
    }
    if (!user) return { ok: false, error: "Sesi berakhir, silakan login ulang" };
    if (await isMfaPending(supabase, user))
      return { ok: false, error: "Masukkan kode verifikasi dua langkah terlebih dahulu" };

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (!profile) return { ok: false, error: "Profil tidak ditemukan" };
    if (opts.roles && !opts.roles.includes(profile.role)) return { ok: false, error: "Akses ditolak" };

    try {
      const data = await opts.handler(parsed.data, { supabase, userId: user.id, role: profile.role });
      return { ok: true, data };
    } catch (e) {
      if (e instanceof UserFacingError) return { ok: false, error: e.message };
      // redirect()/notFound() dari next/navigation harus diteruskan
      if (
        e instanceof Error &&
        "digest" in e &&
        typeof e.digest === "string" &&
        e.digest.startsWith("NEXT_")
      ) {
        throw e;
      }
      return { ok: false, error: mapPostgrestError(e) };
    }
  };
}
