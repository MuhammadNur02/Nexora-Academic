"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { env } from "@/config/env";
import { serverEnv } from "@/config/env.server";
import { roleHome, type UserRole } from "@/config/nav";
import type { ActionResult } from "@/lib/action";
import { isMfaPending } from "@/lib/supabase/mfa";
import { createClient } from "@/lib/supabase/server";

import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  safeNextPath,
  switchRoleSchema,
} from "./schemas";

export async function loginAction(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian Anda",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  // Pesan generik: jangan bocorkan apakah email terdaftar (Agent.md §8)
  if (error || !data.user) {
    // Log hanya kode/status (tanpa email/password) untuk diagnosis
    if (error && error.code !== "invalid_credentials")
      console.error("loginAction", error.status, error.code ?? error.name);
    // Gangguan server (timeout/5xx) ≠ kredensial salah — tidak membocorkan keberadaan akun
    if (error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) {
      return { ok: false, error: "Layanan sedang sibuk. Coba lagi sebentar lagi." };
    }
    return { ok: false, error: "Email atau password salah" };
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  if (!profile) {
    await supabase.auth.signOut({ scope: "local" });
    return { ok: false, error: "Akun belum terdaftar di sistem akademik. Hubungi BAAK." };
  }

  const home = roleHome[profile.role];
  const next = safeNextPath(parsed.data.next);
  // `next` hanya dipakai bila berada di wilayah peran sendiri (atau halaman umum)
  const sharedPaths = ["/pengumuman", "/notifikasi", "/profil", "/kalender"];
  const allowedNext =
    next && (next.startsWith(home) || sharedPaths.some((p) => next.startsWith(p))) ? next : null;
  const target = allowedNext ?? home;
  if (await isMfaPending(supabase, data.user)) {
    return { ok: true, data: { redirectTo: `/verifikasi-2fa?next=${encodeURIComponent(target)}` } };
  }
  return { ok: true, data: { redirectTo: target } };
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  // "local": hanya sesi perangkat ini — sesi di perangkat lain (dan pengguna akun demo lain) tetap hidup
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

/**
 * Role Switcher (mode demo, FR-AUTH-05): berganti SESI ke akun demo peran tujuan.
 * Peran tidak pernah dipalsukan di client — RLS & guard diuji secara nyata (Agent.md §9).
 */
export async function switchRoleAction(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  if (!env.NEXT_PUBLIC_DEMO_MODE) return { ok: false, error: "Mode demo tidak aktif" };

  const parsed = switchRoleSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Peran tidak valid" };

  const secrets = serverEnv();
  if (!secrets.DEMO_PASSWORD) return { ok: false, error: "DEMO_PASSWORD belum dikonfigurasi di server" };

  const emails: Record<UserRole, string> = {
    mahasiswa: secrets.DEMO_MAHASISWA_EMAIL,
    dosen: secrets.DEMO_DOSEN_EMAIL,
    admin: secrets.DEMO_ADMIN_EMAIL,
  };

  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  const { error } = await supabase.auth.signInWithPassword({
    email: emails[parsed.data.role],
    password: secrets.DEMO_PASSWORD,
  });
  if (error)
    return { ok: false, error: "Gagal masuk ke akun demo. Pastikan seed database sudah dijalankan." };

  return { ok: true, data: { redirectTo: roleHome[parsed.data.role] } };
}

/**
 * FR-AUTH-03: kirim tautan reset. Selalu sukses di sisi UI agar tidak membocorkan
 * apakah email terdaftar. Tautan kembali ke /auth/callback → /reset-password.
 */
export async function requestPasswordResetAction(raw: unknown): Promise<ActionResult<null>> {
  const parsed = forgotPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian Anda",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const supabase = await createClient();
  const redirectTo = new URL("/auth/callback?next=/reset-password", env.NEXT_PUBLIC_APP_URL).toString();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo });
  if (error && error.status === 429) {
    return { ok: false, error: "Terlalu banyak permintaan. Coba lagi beberapa menit lagi." };
  }
  if (error) console.error("resetPasswordForEmail", error.message);
  return { ok: true, data: null };
}

/** Set password baru untuk sesi pemulihan yang dibuat oleh /auth/callback. */
export async function updatePasswordAction(raw: unknown): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = resetPasswordSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali isian Anda",
      fieldErrors: z.flattenError(parsed.error).fieldErrors as Record<string, string[]>,
    };
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Tautan reset sudah kedaluwarsa. Minta tautan baru." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    return {
      ok: false,
      error:
        error.code === "same_password"
          ? "Gunakan password yang berbeda dari sebelumnya"
          : "Gagal menyimpan password baru",
    };
  }
  return { ok: true, data: { redirectTo: "/dashboard" } };
}
