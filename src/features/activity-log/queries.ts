import "server-only";

import { createClient } from "@/lib/supabase/server";

import { LOG_CATEGORIES, type LogCategory } from "./labels";

export const LOG_PAGE_SIZE = 25;

function range(page: number) {
  const from = (page - 1) * LOG_PAGE_SIZE;
  return [from, from + LOG_PAGE_SIZE - 1] as const;
}

/** Riwayat audit_logs (RLS: hanya admin), terbaru dulu, dengan nama pelaku. */
export async function getActivityLog({ category, page }: { category: LogCategory | null; page: number }) {
  const supabase = await createClient();
  let q = supabase
    .from("audit_logs")
    .select("id, action, entity, entity_id, payload, created_at, actor:profiles(full_name, role)", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(...range(page));
  if (category) {
    q = q.or(LOG_CATEGORIES[category].prefixes.map((p) => `action.like.${p}*`).join(","));
  }
  const { data, count, error } = await q;
  if (error) throw error;
  const payloadOf = (p: unknown) =>
    p && typeof p === "object" && !Array.isArray(p) ? (p as Record<string, unknown>) : null;
  // Nama mahasiswa yang disebut di payload (mis. perubahan absensi manual)
  const studentIds = [
    ...new Set(
      data.map((r) => payloadOf(r.payload)?.student_id).filter((v): v is string => typeof v === "string"),
    ),
  ];
  const names = new Map<string, string>();
  if (studentIds.length) {
    const { data: people, error: pErr } = await supabase
      .from("profiles")
      .select("id, full_name, nim")
      .in("id", studentIds);
    if (pErr) throw pErr;
    for (const p of people) names.set(p.id, p.nim ? `${p.full_name} (${p.nim})` : p.full_name);
  }
  return {
    total: count ?? 0,
    rows: data.map((r) => ({
      id: r.id,
      action: r.action,
      entity: r.entity,
      payload: payloadOf(r.payload),
      subject: (() => {
        const id = payloadOf(r.payload)?.student_id;
        return typeof id === "string" ? (names.get(id) ?? null) : null;
      })(),
      createdAt: r.created_at,
      actor: r.actor ? { name: r.actor.full_name, role: r.actor.role } : null,
    })),
  };
}

/** Error aplikasi yang tercatat (server & browser), terbaru dulu. */
export async function getAppErrors({ kind, page }: { kind: "server" | "client" | null; page: number }) {
  const supabase = await createClient();
  let q = supabase
    .from("app_errors")
    .select("id, kind, message, digest, path, method, stack, created_at, user:profiles(full_name)", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(...range(page));
  if (kind) q = q.eq("kind", kind);
  const { data, count, error } = await q;
  if (error) throw error;
  return { total: count ?? 0, rows: data };
}

export async function getLogStats() {
  const supabase = await createClient();
  const now = Date.now();
  const since = (h: number) => new Date(now - h * 3_600_000).toISOString();
  const [week, today, errors, actors] = await Promise.all([
    supabase
      .from("audit_logs")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since(24 * 7)),
    supabase.from("audit_logs").select("id", { count: "exact", head: true }).gte("created_at", since(24)),
    supabase.from("app_errors").select("id", { count: "exact", head: true }).gte("created_at", since(24)),
    supabase
      .from("audit_logs")
      .select("actor_id")
      .gte("created_at", since(24 * 7))
      .limit(1000),
  ]);
  for (const r of [week, today, errors, actors]) if (r.error) throw r.error;
  return {
    week: week.count ?? 0,
    today: today.count ?? 0,
    errors24h: errors.count ?? 0,
    actors: new Set((actors.data ?? []).map((a) => a.actor_id).filter(Boolean)).size,
  };
}
