"use server";

import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { logAppError } from "./log-error";

const schema = z.object({
  message: z.string().min(1).max(2000),
  stack: z.string().max(8000).optional(),
  path: z.string().max(500).optional(),
});

// Batas sederhana per instance agar endpoint ini tidak bisa dipakai membanjiri log.
let windowStart = 0;
let windowCount = 0;

/** Dipanggil error boundary di browser untuk error yang TIDAK berasal dari server (tanpa digest). */
export async function reportClientError(raw: unknown): Promise<void> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return;
  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    windowCount = 0;
  }
  if (++windowCount > 30) return;
  let userId: string | null = null;
  try {
    const { data } = await (await createClient()).auth.getClaims();
    userId = typeof data?.claims.sub === "string" ? data.claims.sub : null;
  } catch {
    userId = null;
  }
  await logAppError({ kind: "client", ...parsed.data, userId });
}
