"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";

import { splitServerErrors } from "./utils";

/** FR-KRS-04: buat KRS draf (satu-satunya jalur: RPC `ensure_krs`, max SKS dihitung server). */
export const startKrsAction = createAction({
  schema: z.object({}),
  roles: ["mahasiswa"],
  handler: async (_input, { supabase }) => {
    const { data, error } = await supabase.rpc("ensure_krs");
    if (error) throw error;
    refresh();
    return { krsId: data.id };
  },
});

const itemSchema = z.object({ krsId: z.uuid(), classId: z.uuid() });

/** FR-KRS-03: tambah kelas. RLS memastikan KRS milik sendiri, masih bisa diedit, & kelas di periode yang sama. */
export const addKrsItemAction = createAction({
  schema: itemSchema,
  roles: ["mahasiswa"],
  handler: async ({ krsId, classId }, { supabase }) => {
    const { error } = await supabase.from("krs_items").insert({ krs_id: krsId, class_id: classId });
    if (error?.code === "23505") return null; // sudah ada — idempoten
    if (error?.code === "42501") throw new UserFacingError("KRS tidak dapat diubah saat ini");
    if (error) throw error;
    refresh();
    return null;
  },
});

export const removeKrsItemAction = createAction({
  schema: itemSchema,
  roles: ["mahasiswa"],
  handler: async ({ krsId, classId }, { supabase }) => {
    const { data, error } = await supabase
      .from("krs_items")
      .delete()
      .eq("krs_id", krsId)
      .eq("class_id", classId)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("KRS tidak dapat diubah saat ini");
    refresh();
    return null;
  },
});

export type SubmitKrsResult = { ok: true } | { ok: false; errors: string[] };

/** FR-KRS-06: ajukan ke dosen wali. Error validasi server dikembalikan per butir. */
export const submitKrsAction = createAction({
  schema: z.object({ krsId: z.uuid() }),
  roles: ["mahasiswa"],
  handler: async ({ krsId }, { supabase }): Promise<SubmitKrsResult> => {
    const { error } = await supabase.rpc("submit_krs", { p_krs_id: krsId });
    if (error?.code === "P0001") return { ok: false, errors: splitServerErrors(error.message) };
    if (error) throw error;
    refresh();
    return { ok: true };
  },
});
