"use server";

import { refresh } from "next/cache";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { processRequestSchema, transcriptRequestSchema } from "./schemas";

/** Mahasiswa mengajukan legalisir transkrip (RLS: status awal 'diajukan'; trigger: maks. 3 aktif). */
export const requestTranscriptAction = createAction({
  schema: transcriptRequestSchema,
  roles: ["mahasiswa"],
  handler: async ({ copies, purpose }, { supabase, userId }) => {
    const { error } = await supabase
      .from("transcript_requests")
      .insert({ student_id: userId, copies, purpose });
    if (error) {
      if (error.code === "P0001") throw new UserFacingError(error.message);
      throw error;
    }
    refresh();
    return null;
  },
});

/** BAAK memproses permohonan; perubahan status memicu notifikasi ke mahasiswa (trigger DB). */
export const processTranscriptRequestAction = createAction({
  schema: processRequestSchema,
  roles: ["admin"],
  handler: async ({ id, status, adminNote }, { supabase, userId }) => {
    if (status === "ditolak" && !adminNote) {
      throw new UserFacingError("Tuliskan alasan penolakan agar mahasiswa tahu yang harus diperbaiki");
    }
    const { data, error } = await supabase
      .from("transcript_requests")
      .update({ status, admin_note: adminNote || null, processed_by: userId })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Permohonan tidak ditemukan");
    refresh();
    return null;
  },
});
