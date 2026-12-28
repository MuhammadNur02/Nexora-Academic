import "server-only";

import { timingSafeEqual } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { env } from "@/config/env";
import type { Database } from "@/types/database.types";

/**
 * Konfigurasi kanal keluar (email/push/log error). Semuanya OPSIONAL: bila env kosong,
 * kanal terkait dilewati tanpa menggagalkan aplikasi.
 */
export function deliveryConfig() {
  const e = process.env;
  const port = Number(e.SMTP_PORT || 587);
  return {
    secret: e.INTERNAL_API_SECRET && e.INTERNAL_API_SECRET.length >= 16 ? e.INTERNAL_API_SECRET : null,
    smtp: e.SMTP_HOST
      ? {
          host: e.SMTP_HOST,
          port,
          secure: e.SMTP_SECURE ? e.SMTP_SECURE === "true" : port === 465,
          user: e.SMTP_USER || undefined,
          pass: e.SMTP_PASS || undefined,
          from: e.SMTP_FROM || `${env.NEXT_PUBLIC_APP_NAME} <noreply@localhost>`,
        }
      : null,
    vapid:
      e.NEXT_PUBLIC_VAPID_PUBLIC_KEY && e.VAPID_PRIVATE_KEY
        ? {
            publicKey: e.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
            privateKey: e.VAPID_PRIVATE_KEY,
            subject: e.VAPID_SUBJECT || env.NEXT_PUBLIC_APP_URL,
          }
        : null,
  };
}

/** Bandingkan rahasia dengan waktu konstan. */
export function secretMatches(given: string | null, expected: string | null): boolean {
  if (!given || !expected) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Klien anon tanpa sesi — hanya untuk RPC security definer yang dijaga rahasia internal
 * (log_app_error, prune_push_subscription, health_check). Tidak memakai service role.
 */
export function createAnonRpcClient() {
  return createClient<Database>(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
