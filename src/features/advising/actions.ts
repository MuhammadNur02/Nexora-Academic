"use server";

import { refresh } from "next/cache";

import { createAction } from "@/lib/action";
import { mapPostgrestError, UserFacingError } from "@/lib/errors";

import {
  advisingSessionSchema,
  bulkApproveSchema,
  deleteAdvisingSessionSchema,
  reviewKrsSchema,
  wibDateTimeToIso,
} from "./rules";

/** FR-PRW-03 — setujui / tolak lewat RPC review_krs (cek wali, status, kuota, catatan ≥ 10). */
export const reviewKrsAction = createAction({
  schema: reviewKrsSchema,
  roles: ["dosen", "admin"],
  handler: async ({ krsId, approve, note }, { supabase }) => {
    const { error } = await supabase.rpc("review_krs", {
      p_krs_id: krsId,
      p_approve: approve,
      p_note: note || undefined,
    });
    if (error) throw error;
    refresh();
    return { status: approve ? "approved" : "rejected" };
  },
});

/** FR-PRW-04 — setujui beberapa KRS; tiap KRS diproses sendiri agar satu gagal tidak menggagalkan semua. */
export const bulkApproveKrsAction = createAction({
  schema: bulkApproveSchema,
  roles: ["dosen", "admin"],
  handler: async ({ krsIds }, { supabase }) => {
    const failed: { krsId: string; error: string }[] = [];
    for (const krsId of krsIds) {
      const { error } = await supabase.rpc("review_krs", { p_krs_id: krsId, p_approve: true });
      if (error) failed.push({ krsId, error: mapPostgrestError(error) });
    }
    refresh();
    return { approved: krsIds.length - failed.length, failed };
  },
});

/** Dosen wali menjadwalkan perwalian (satu mahasiswa / semua bimbingan); trigger DB mengirim notifikasi. */
export const scheduleAdvisingAction = createAction({
  schema: advisingSessionSchema,
  roles: ["dosen"],
  handler: async ({ studentId, date, time, durationMinutes, location, note }, { supabase, userId }) => {
    const startsAt = wibDateTimeToIso(date, time);
    if (Date.parse(startsAt) < Date.now()) throw new UserFacingError("Waktu perwalian sudah lewat");
    const { error } = await supabase.from("advising_sessions").insert({
      advisor_id: userId,
      student_id: studentId || null,
      starts_at: startsAt,
      duration_minutes: durationMinutes,
      location,
      note: note || null,
    });
    if (error) throw error;
    refresh();
    return null;
  },
});

export const deleteAdvisingSessionAction = createAction({
  schema: deleteAdvisingSessionSchema,
  roles: ["dosen"],
  handler: async ({ id }, { supabase }) => {
    const { data, error } = await supabase.from("advising_sessions").delete().eq("id", id).select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Jadwal tidak ditemukan");
    refresh();
    return null;
  },
});
