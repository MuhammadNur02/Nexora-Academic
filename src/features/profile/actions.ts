"use server";

import { createClient as createStatelessClient } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";

import { env } from "@/config/env";
import { storedFileMatches } from "@/lib/storage-sniff";
import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";
import type { ServerSupabase } from "@/lib/supabase/server";
import type { Database } from "@/types/database.types";

import {
  AVATAR_MAX_BYTES,
  changePasswordSchema,
  emailNotificationsSchema,
  isAvatarMime,
  isOwnAvatarPath,
  notificationPrefsSchema,
  profileSchema,
  pushEndpointSchema,
  pushSubscriptionSchema,
  revokeSessionSchema,
  setAvatarSchema,
} from "./schemas";

const AVATAR_BUCKET = "avatars";

/** Simpan nama panggilan & nomor telepon (field identitas lain dikunci trigger protect_profile_fields). */
export const updateProfileAction = createAction({
  schema: profileSchema,
  handler: async ({ nickname, phone }, { supabase, userId }) => {
    const { error } = await supabase
      .from("profiles")
      .update({ nickname: nickname || null, phone: phone || null })
      .eq("id", userId);
    if (error) throw error;
    refresh();
    return null;
  },
});

/** Hapus objek avatar lama milik user, kecuali `keep`. */
async function pruneAvatars(supabase: ServerSupabase, userId: string, keep?: string) {
  const { data } = await supabase.storage.from(AVATAR_BUCKET).list(userId, { limit: 100 });
  const stale = (data ?? []).map((o) => `${userId}/${o.name}`).filter((p) => p !== keep);
  if (stale.length) await supabase.storage.from(AVATAR_BUCKET).remove(stale);
}

/**
 * Pasang avatar yang sudah diunggah browser ke `avatars/{uid}/…` (policy storage: folder = uid).
 * Server memverifikasi ulang path, ukuran, & MIME objek sebelum menyimpan URL publiknya.
 */
export const setAvatarAction = createAction({
  schema: setAvatarSchema,
  handler: async ({ path }, { supabase, userId }) => {
    if (!isOwnAvatarPath(path, userId)) throw new UserFacingError("Lokasi file tidak valid");
    const bucket = supabase.storage.from(AVATAR_BUCKET);
    const { data: info, error: infoErr } = await bucket.info(path);
    if (infoErr || !info) throw new UserFacingError("File foto tidak ditemukan. Unggah ulang.");
    const mime = info.contentType ?? "";
    if (!isAvatarMime(mime) || !info.size || info.size > AVATAR_MAX_BYTES) {
      await bucket.remove([path]);
      throw new UserFacingError("Foto harus PNG, JPG, atau WebP maksimal 2 MB");
    }
    if (!(await storedFileMatches(supabase, AVATAR_BUCKET, path, mime.split("/")[1] ?? ""))) {
      await bucket.remove([path]);
      throw new UserFacingError("Isi file bukan gambar yang valid");
    }
    const { publicUrl } = bucket.getPublicUrl(path).data;
    const { error } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", userId);
    if (error) {
      await bucket.remove([path]);
      throw error;
    }
    await pruneAvatars(supabase, userId, path);
    refresh();
    return { avatarUrl: publicUrl };
  },
});

export const removeAvatarAction = createAction({
  schema: z.object({}),
  handler: async (_input, { supabase, userId }) => {
    const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", userId);
    if (error) throw error;
    await pruneAvatars(supabase, userId);
    refresh();
    return null;
  },
});

/**
 * Ganti password dari halaman profil. Password lama diverifikasi dengan client tanpa sesi
 * (tidak menyentuh cookie), lalu password baru disimpan pada sesi aktif.
 */
export const changePasswordAction = createAction({
  schema: changePasswordSchema,
  handler: async ({ current, password }, { supabase }) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) throw new UserFacingError("Sesi berakhir, silakan login ulang");

    const verifier = createStatelessClient<Database>(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { data: check, error: checkErr } = await verifier.auth.signInWithPassword({
      email: user.email,
      password: current,
    });
    if (checkErr || check.user?.id !== user.id) throw new UserFacingError("Kata sandi saat ini salah");
    // Sesi verifikasi tidak dipakai — cabut agar tidak menumpuk refresh token.
    await verifier.auth.signOut({ scope: "local" });

    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      throw new UserFacingError(
        error.code === "same_password"
          ? "Gunakan password yang berbeda dari sebelumnya"
          : error.code === "weak_password"
            ? "Password terlalu lemah"
            : "Gagal menyimpan password baru",
      );
    }
    return null;
  },
});

/** Simpan kategori notifikasi yang dimatikan (trigger DB membatalkan notifikasi kategori tsb). */
export const updateNotificationPrefsAction = createAction({
  schema: notificationPrefsSchema,
  handler: async ({ disabled }, { supabase, userId }) => {
    const { error } = await supabase
      .from("notification_preferences")
      .upsert({ user_id: userId, disabled: [...new Set(disabled)] }, { onConflict: "user_id" });
    if (error) throw error;
    return null;
  },
});

/** Nyalakan/matikan salinan notifikasi lewat email (dibaca trigger dispatch_notification). */
export const setEmailNotificationsAction = createAction({
  schema: emailNotificationsSchema,
  handler: async ({ enabled }, { supabase, userId }) => {
    const { error } = await supabase
      .from("notification_preferences")
      .upsert({ user_id: userId, email_enabled: enabled }, { onConflict: "user_id" });
    if (error) throw error;
    return null;
  },
});

/** Simpan langganan Web Push perangkat ini (RPC memindahkan endpoint bila sebelumnya milik akun lain). */
export const registerPushAction = createAction({
  schema: pushSubscriptionSchema,
  handler: async ({ endpoint, keys }, { supabase }) => {
    const ua = (await headers()).get("user-agent");
    const { error } = await supabase.rpc("register_push_subscription", {
      p_endpoint: endpoint,
      p_p256dh: keys.p256dh,
      p_auth: keys.auth,
      p_user_agent: ua?.slice(0, 300) ?? undefined,
    });
    if (error) throw error;
    return null;
  },
});

export const unregisterPushAction = createAction({
  schema: pushEndpointSchema,
  handler: async ({ endpoint }, { supabase }) => {
    const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
    if (error) throw error;
    return null;
  },
});

/** Keluarkan satu sesi login lain milik sendiri (RPC security definer, dicek user_id = auth.uid()). */
export const revokeSessionAction = createAction({
  schema: revokeSessionSchema,
  handler: async ({ sessionId }, { supabase }) => {
    const { data, error } = await supabase.rpc("revoke_my_session", { p_session_id: sessionId });
    if (error) throw error;
    if (!data) throw new UserFacingError("Sesi tidak ditemukan atau sudah berakhir");
    refresh();
    return null;
  },
});

/** Keluar dari semua perangkat lain; sesi di perangkat ini tetap aktif. */
export const signOutOthersAction = createAction({
  schema: z.object({}),
  handler: async (_input, { supabase }) => {
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) throw error;
    refresh();
    return null;
  },
});
