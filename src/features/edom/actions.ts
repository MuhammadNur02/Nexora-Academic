"use server";

import { refresh } from "next/cache";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { setEdomOpenSchema, submitEdomSchema } from "./schemas";

/** Mahasiswa mengirim EDOM (RPC memeriksa peserta, EDOM dibuka, belum pernah mengisi, semua butir 1–5). */
export const submitEdomAction = createAction({
  schema: submitEdomSchema,
  roles: ["mahasiswa"],
  handler: async ({ classId, scores, comment }, { supabase }) => {
    const { error } = await supabase.rpc("submit_edom", {
      p_class_id: classId,
      p_scores: scores,
      p_comment: comment || undefined,
    });
    if (error) {
      if (error.code === "P0001") throw new UserFacingError(error.message);
      throw error;
    }
    refresh();
    return null;
  },
});

/** BAAK membuka/menutup EDOM satu periode (membuka → notifikasi ke seluruh peserta kelas). */
export const setEdomOpenAction = createAction({
  schema: setEdomOpenSchema,
  roles: ["admin"],
  handler: async ({ periodId, open }, { supabase }) => {
    const { error } = await supabase.rpc("set_edom_open", { p_period_id: periodId, p_open: open });
    if (error) throw error;
    refresh();
    return null;
  },
});
