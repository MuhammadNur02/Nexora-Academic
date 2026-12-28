"use server";

import { z } from "zod";

import { createAction } from "@/lib/action";

export type CommandEntry = { id: string; label: string; hint: string; href: string };
export type CommandData = { classes: CommandEntry[]; assignments: CommandEntry[] };

/**
 * Data nyata untuk command palette (T3.6.5): kelas & tugas milik pengguna di periode aktif.
 * Dimuat saat palette pertama kali dibuka, memakai sesi pengguna (RLS tetap berlaku).
 */
export const getCommandDataAction = createAction({
  schema: z.object({}),
  handler: async (_input, { supabase, userId, role }): Promise<CommandData> => {
    if (role === "admin") return { classes: [], assignments: [] };

    let classRows: { id: string; class_name: string; courses: { code: string; name: string } | null }[] = [];
    if (role === "mahasiswa") {
      const { data, error } = await supabase
        .from("enrollments")
        .select(
          "course_classes!inner(id, class_name, courses(code, name), academic_periods!inner(is_active))",
        )
        .eq("student_id", userId)
        .eq("status", "active")
        .eq("course_classes.academic_periods.is_active", true);
      if (error) throw error;
      classRows = data.map((e) => e.course_classes);
    } else {
      const { data, error } = await supabase
        .from("course_classes")
        .select("id, class_name, courses(code, name), academic_periods!inner(is_active)")
        .eq("lecturer_id", userId)
        .eq("academic_periods.is_active", true);
      if (error) throw error;
      classRows = data;
    }

    const classIds = classRows.map((c) => c.id);
    const nameOf = new Map(classRows.map((c) => [c.id, `${c.courses?.name ?? ""} · ${c.class_name}`]));
    let asg: { id: string; title: string; class_id: string }[] = [];
    if (classIds.length) {
      let q = supabase.from("assignments").select("id, title, class_id").in("class_id", classIds);
      if (role === "mahasiswa") q = q.eq("is_published", true);
      const { data, error } = await q.order("due_at", { ascending: false }).limit(100);
      if (error) throw error;
      asg = data;
    }

    const classHref = (id: string) =>
      role === "mahasiswa" ? `/mahasiswa/perkuliahan/${id}` : `/dosen/kelas/${id}`;
    return {
      classes: classRows.map((c) => ({
        id: c.id,
        label: c.courses?.name ?? "Kelas",
        hint: `${c.courses?.code ?? ""} · Kelas ${c.class_name}`,
        href: classHref(c.id),
      })),
      assignments: asg.map((a) => ({
        id: a.id,
        label: a.title,
        hint: nameOf.get(a.class_id) ?? "",
        href: role === "mahasiswa" ? `/mahasiswa/tugas/${a.id}` : `/dosen/kelas/${a.class_id}/tugas/${a.id}`,
      })),
    };
  },
});
