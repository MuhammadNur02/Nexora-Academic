"use server";

import { refresh } from "next/cache";

import { createAction } from "@/lib/action";

import { academicRulesSchema, gradeScaleSchema } from "./rules";

/** BAAK menyimpan skala nilai; DB memvalidasi ulang, menghitung ulang nilai yang belum final, & mengaudit. */
export const saveGradeScaleAction = createAction({
  schema: gradeScaleSchema,
  roles: ["admin"],
  handler: async ({ rows }, { supabase }) => {
    const { data, error } = await supabase.rpc("set_grade_scale", {
      p_rows: rows.map((r) => ({ letter: r.letter, min_score: r.minScore, point: r.point })),
    });
    if (error) throw error;
    refresh();
    return { recomputed: data };
  },
});

/** BAAK menyimpan batas SKS per IPS + minimal kehadiran UAS + ambang responden EDOM. */
export const saveAcademicRulesAction = createAction({
  schema: academicRulesSchema,
  roles: ["admin"],
  handler: async (v, { supabase }) => {
    const { error } = await supabase.rpc("set_academic_rules", {
      p_default_max_credits: v.defaultMaxCredits,
      p_exam_min_attendance: v.examMinAttendance,
      p_edom_min_responses: v.edomMinResponses,
      p_credit_rows: v.creditRows.map((r) => ({ min_ips: r.minIps, max_credits: r.maxCredits })),
    });
    if (error) throw error;
    refresh();
    return null;
  },
});
