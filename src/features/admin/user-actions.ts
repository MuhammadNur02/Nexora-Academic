"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";
import { UserFacingError } from "@/lib/errors";
import { createAdminClient } from "@/lib/supabase/admin";

import { temporaryPassword, updateUserSchema, userSchema, type UserInput } from "./schemas";

/**
 * FR-ADM-03 — pembuatan akun lewat Supabase Auth Admin API (service role, server-only).
 * Peran admin DIVERIFIKASI dulu oleh createAction (sesi + profiles.role) sebelum service role dipakai.
 * Profil dibuat trigger handle_new_user dari user_metadata.
 */
async function createOne(input: UserInput) {
  const admin = createAdminClient();
  const password = temporaryPassword();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: input.fullName,
      role: input.role,
      nim: input.role === "mahasiswa" ? (input.nim ?? "") : "",
      nidn: input.role === "dosen" ? (input.nidn ?? "") : "",
      study_program_id: input.studyProgramId ?? "",
      advisor_id: input.role === "mahasiswa" ? (input.advisorId ?? "") : "",
      entry_year: input.entryYear ? String(input.entryYear) : "",
      current_semester: input.currentSemester ? String(input.currentSemester) : "",
    },
  });
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("already") || msg.includes("registered") || error.code === "email_exists") {
      throw new UserFacingError(`Email ${input.email} sudah terdaftar`);
    }
    if (msg.includes("database error"))
      throw new UserFacingError("NIM/NIDN sudah dipakai atau data tidak valid");
    throw new UserFacingError("Gagal membuat akun");
  }
  return { id: data.user.id, email: input.email, password };
}

/** audit_logs tidak punya policy insert untuk client → ditulis service role dengan actor = admin pemanggil. */
async function audit(actorId: string, action: string, payload: Record<string, string | number>) {
  await createAdminClient()
    .from("audit_logs")
    .insert({ actor_id: actorId, action, entity: "profiles", payload });
}

export const createUserAction = createAction({
  schema: userSchema,
  roles: ["admin"],
  handler: async (input, { userId }) => {
    const created = await createOne(input);
    await audit(userId, "user.create", { email: created.email, role: input.role });
    refresh();
    // Password sementara ditampilkan SEKALI ke admin untuk diserahkan ke pengguna; tidak disimpan.
    return created;
  },
});

export const importUsersAction = createAction({
  schema: z.object({ rows: z.array(userSchema).min(1).max(500) }),
  roles: ["admin"],
  handler: async ({ rows }, { userId }) => {
    const created: { email: string; password: string }[] = [];
    const failed: { email: string; error: string }[] = [];
    for (const r of rows) {
      try {
        const c = await createOne(r);
        created.push({ email: c.email, password: c.password });
      } catch (e) {
        failed.push({
          email: r.email,
          error: e instanceof UserFacingError ? e.message : "Gagal membuat akun",
        });
      }
    }
    await audit(userId, "user.import", { created: created.length, failed: failed.length });
    refresh();
    return { created, failed };
  },
});

/** Ubah data akademik & plotting dosen wali — cukup sesi admin (RLS admin_all + protect_profile_fields). */
export const updateUserAction = createAction({
  schema: updateUserSchema,
  roles: ["admin"],
  handler: async (u, { supabase }) => {
    if (u.advisorId) {
      const { data: adv } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", u.advisorId)
        .maybeSingle();
      if (adv?.role !== "dosen") throw new UserFacingError("Dosen wali harus akun dosen");
    }
    const { data, error } = await supabase
      .from("profiles")
      .update({
        full_name: u.fullName,
        study_program_id: u.studyProgramId,
        advisor_id: u.advisorId,
        current_semester: u.currentSemester,
      })
      .eq("id", u.id)
      .select("id");
    if (error) throw error;
    if (!data.length) throw new UserFacingError("Pengguna tidak ditemukan");
    const priv = await supabase.from("profile_private").upsert(
      {
        user_id: u.id,
        nik: u.nik || null,
        religion: u.religion || null,
        gender: u.gender || null,
        birth_place: u.birthPlace || null,
        birth_date: u.birthDate || null,
      },
      { onConflict: "user_id" },
    );
    if (priv.error) throw priv.error;
    refresh();
    return null;
  },
});
