import { zipSync, type Zippable } from "fflate";
import { NextResponse } from "next/server";
import { z } from "zod";

import { zipEntryName } from "@/features/teaching/assignment-rules";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Batas total agar route tidak menghabiskan memori server (tugas maks. 50 MB/berkas). */
const MAX_TOTAL_BYTES = 300 * 1024 * 1024;

/**
 * FR-TGS-06 — unduh semua pengumpulan sebagai ZIP. Hanya dosen pengampu:
 * baris & berkas dibaca dengan sesi user → RLS `submissions.lecturer_read` + storage `submissions_lecturer_read`.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/tugas/[assignmentId]/zip">) {
  const { assignmentId } = await ctx.params;
  if (!z.uuid().safeParse(assignmentId).success) {
    return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });
  }
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Sesi berakhir, silakan login ulang" }, { status: 401 });
  if (profile.role !== "dosen") return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const supabase = await createClient();
  const { data: asg } = await supabase
    .from("assignments")
    .select("id, title, course_classes!inner(lecturer_id, class_name, courses(code))")
    .eq("id", assignmentId)
    .eq("course_classes.lecturer_id", profile.id)
    .maybeSingle();
  if (!asg) return NextResponse.json({ error: "Tugas tidak ditemukan" }, { status: 404 });

  const { data: subs, error } = await supabase
    .from("submissions")
    .select("storage_path, file_name, file_size, student:profiles!student_id(full_name, nim)")
    .eq("assignment_id", assignmentId);
  if (error) return NextResponse.json({ error: "Gagal membaca pengumpulan" }, { status: 500 });
  if (!subs.length) return NextResponse.json({ error: "Belum ada pengumpulan" }, { status: 409 });
  const total = subs.reduce((s, x) => s + Number(x.file_size), 0);
  if (total > MAX_TOTAL_BYTES) {
    return NextResponse.json(
      { error: "Total berkas terlalu besar untuk diunduh sekaligus" },
      { status: 413 },
    );
  }

  const files: Zippable = {};
  const taken = new Set<string>();
  const missing: string[] = [];
  for (const s of subs) {
    const { data: blob } = await supabase.storage.from("submissions").download(s.storage_path);
    const name = zipEntryName(s.student?.nim ?? "", s.student?.full_name ?? "", s.file_name, taken);
    if (!blob) {
      missing.push(name);
      continue;
    }
    // Berkas sudah terkompresi (pdf/docx/zip) → simpan tanpa deflate ulang
    files[name] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
  }
  if (missing.length) {
    files["_BERKAS_TIDAK_DITEMUKAN.txt"] = new TextEncoder().encode(missing.join("\r\n"));
  }
  const zip = zipSync(files);
  const cls = asg.course_classes;
  const fname = zipEntryName(
    cls?.courses?.code ?? "TUGAS",
    `${cls?.class_name ?? ""}_${asg.title}`,
    "pengumpulan.zip",
    new Set(),
  );

  return new NextResponse(new Uint8Array(zip), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${fname}"`,
      "cache-control": "private, no-store",
    },
  });
}
