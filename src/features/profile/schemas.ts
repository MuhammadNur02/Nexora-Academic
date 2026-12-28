import { z } from "zod";

import { resetPasswordSchema } from "@/features/auth/schemas";

import { NOTIFICATION_CATEGORIES } from "./notification-categories";

/** Sama dengan constraint DB `profiles.phone ~ '^\+?[0-9 -]{8,20}$'`; string kosong = hapus. */
export const PHONE_PATTERN = /^\+?[0-9 -]{8,20}$/;

export const phoneSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((v) => v === "" || PHONE_PATTERN.test(v), {
      error: "Gunakan 8–20 digit; boleh diawali + dan memakai spasi/tanda hubung",
    }),
});
export type PhoneInput = z.infer<typeof phoneSchema>;

/** Sama dengan constraint DB `profiles_nickname_check` (1–30 karakter); string kosong = pakai nama depan. */
export const NICKNAME_MAX = 30;

/** Data yang boleh diubah sendiri: nama panggilan + nomor telepon (trigger protect_profile_fields). */
export const profileSchema = phoneSchema.extend({
  nickname: z
    .string()
    .trim()
    .max(NICKNAME_MAX, { error: `Nama panggilan maksimal ${NICKNAME_MAX} karakter` }),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({ current: z.string().min(1, { error: "Masukkan kata sandi saat ini" }).max(128) })
  .and(resetPasswordSchema)
  .refine((v) => v.current !== v.password, {
    error: "Gunakan kata sandi yang berbeda dari sebelumnya",
    path: ["password"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Bucket `avatars`: batas sama dengan konfigurasi storage (2 MB, png/jpeg/webp). */
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MIME = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;
export type AvatarMime = keyof typeof AVATAR_MIME;

export function isAvatarMime(type: string): type is AvatarMime {
  return Object.hasOwn(AVATAR_MIME, type);
}

export function validateAvatarFile(file: { size: number; type: string }): string | null {
  if (!isAvatarMime(file.type)) return "Gunakan gambar PNG, JPG, atau WebP";
  if (file.size <= 0) return "File kosong";
  if (file.size > AVATAR_MAX_BYTES) return "Ukuran foto maksimal 2 MB";
  return null;
}

/** Path objek avatar: `{userId}/{timestamp}.{ext}` — folder pertama wajib = id user (policy storage). */
export function avatarPath(userId: string, mime: AvatarMime, now = Date.now()): string {
  return `${userId}/${now}.${AVATAR_MIME[mime]}`;
}

const AVATAR_PATH_RE = /^([0-9a-f-]{36})\/(\d{10,16})\.(png|jpg|webp)$/;

export function isOwnAvatarPath(path: string, userId: string): boolean {
  const m = AVATAR_PATH_RE.exec(path);
  return Boolean(m && m[1] === userId);
}

export const setAvatarSchema = z.object({ path: z.string().max(80) });

export const notificationPrefsSchema = z.object({
  disabled: z.array(z.enum(NOTIFICATION_CATEGORIES)).max(NOTIFICATION_CATEGORIES.length),
});

export const emailNotificationsSchema = z.object({ enabled: z.boolean() });

/** Bentuk PushSubscription.toJSON() dari browser. */
export const pushSubscriptionSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(20).max(200), auth: z.string().min(8).max(100) }),
});
export const pushEndpointSchema = z.object({ endpoint: z.url().max(1000) });

export const revokeSessionSchema = z.object({ sessionId: z.uuid() });
