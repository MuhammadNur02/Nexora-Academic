"use server";

import { z } from "zod";

import { createAction } from "@/lib/action";

/** Tandai pengumuman sebagai sudah dibaca (idempoten; RLS memastikan hanya pengumuman yang terlihat). */
export const markAnnouncementsReadAction = createAction({
  schema: z.object({ ids: z.array(z.uuid()).min(1).max(50) }),
  roles: ["mahasiswa", "dosen"],
  handler: async ({ ids }, { supabase, userId }) => {
    const { error } = await supabase.from("announcement_reads").upsert(
      ids.map((id) => ({ announcement_id: id, user_id: userId })),
      { onConflict: "announcement_id,user_id", ignoreDuplicates: true },
    );
    if (error) throw error;
    return null;
  },
});
