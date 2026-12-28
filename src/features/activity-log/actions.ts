"use server";

import { refresh } from "next/cache";
import { z } from "zod";

import { createAction } from "@/lib/action";

/** Admin mengosongkan log error (RLS admin_delete). Riwayat aktivitas tidak bisa dihapus. */
export const clearAppErrorsAction = createAction({
  schema: z.object({ kind: z.enum(["server", "client"]).nullable() }),
  roles: ["admin"],
  handler: async ({ kind }, { supabase }) => {
    let q = supabase.from("app_errors").delete({ count: "exact" });
    q = kind ? q.eq("kind", kind) : q.gte("id", 0);
    const { error, count } = await q;
    if (error) throw error;
    refresh();
    return { deleted: count ?? 0 };
  },
});
