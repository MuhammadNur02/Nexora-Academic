import "server-only";

import { createClient } from "@/lib/supabase/server";

/** Riwayat permohonan legalisir milik mahasiswa yang login (RLS student_read). */
export async function getMyTranscriptRequests() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transcript_requests")
    .select("id, copies, purpose, status, admin_note, created_at, updated_at")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data;
}

export type MyTranscriptRequest = Awaited<ReturnType<typeof getMyTranscriptRequests>>[number];

/** Semua permohonan untuk BAAK (RLS admin_all), terbaru dulu; nama mahasiswa & pemroses diambil terpisah. */
export async function getTranscriptRequests() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transcript_requests")
    .select(
      "id, copies, purpose, status, admin_note, created_at, updated_at, student_id, processed_by, student:profiles!student_id(full_name, nim, current_semester, study_programs(code, name))",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const processorIds = [...new Set(data.map((r) => r.processed_by).filter((v): v is string => !!v))];
  const { data: processors } = processorIds.length
    ? await supabase.from("profiles").select("id, full_name").in("id", processorIds)
    : { data: [] };
  const nameOf = new Map((processors ?? []).map((p) => [p.id, p.full_name]));
  return data.map((r) => ({
    id: r.id,
    copies: r.copies,
    purpose: r.purpose,
    status: r.status,
    adminNote: r.admin_note,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    student: {
      name: r.student?.full_name ?? "—",
      nim: r.student?.nim ?? null,
      semester: r.student?.current_semester ?? null,
      program: r.student?.study_programs?.name ?? null,
    },
    processedBy: r.processed_by ? (nameOf.get(r.processed_by) ?? null) : null,
  }));
}

export type AdminTranscriptRequest = Awaited<ReturnType<typeof getTranscriptRequests>>[number];
