"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";

import { checkInSchema } from "./schemas";

export type CheckInResult =
  | { ok: true; message: string; meeting: number | null }
  | {
      ok: false;
      code: "FORBIDDEN" | "RATE_LIMITED" | "INVALID" | "EXPIRED" | "NOT_ENROLLED" | "ALREADY" | "UNKNOWN";
      message: string;
    };

const rpcResult = z.object({
  ok: z.boolean(),
  code: z.string(),
  message: z.string(),
  meeting_number: z.number().optional(),
});

const KNOWN = ["FORBIDDEN", "RATE_LIMITED", "INVALID", "EXPIRED", "NOT_ENROLLED", "ALREADY"] as const;

/** FR-ABS-03/04: check-in via RPC `check_in_attendance` (validasi token, kepesertaan, rate limit di DB). */
export const checkInAction = createAction({
  schema: checkInSchema,
  roles: ["mahasiswa"],
  handler: async ({ token, method }, { supabase }): Promise<CheckInResult> => {
    const { data, error } = await supabase.rpc("check_in_attendance", { p_token: token, p_method: method });
    if (error) throw error;
    const r = rpcResult.parse(data);
    if (r.ok) {
      refresh();
      return { ok: true, message: r.message, meeting: r.meeting_number ?? null };
    }
    const code = (KNOWN as readonly string[]).includes(r.code)
      ? (r.code as (typeof KNOWN)[number])
      : "UNKNOWN";
    return { ok: false, code, message: r.message };
  },
});
