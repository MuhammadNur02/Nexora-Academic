import "server-only";

import type { CurrentProfile } from "@/lib/auth";
import { formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

import { type AgendaItem, buildMonthGrid, gridRange, parseMonth, wibDate } from "./rules";

/** Acara kalender akademik + tenggat pribadi (tugas & kuis) dalam rentang grid bulan. */
export async function getCalendar(profile: CurrentProfile, monthParam: unknown) {
  const nowMs = Date.now();
  const ym = parseMonth(monthParam, nowMs);
  const supabase = await createClient();
  const weeks = buildMonthGrid(ym);
  const { from, to } = gridRange(weeks);
  const fromIso = `${from}T00:00:00+07:00`;
  const toIso = `${to}T23:59:59+07:00`;
  const personal = profile.role !== "admin";

  const [events, assignments, quizzes, advising] = await Promise.all([
    supabase
      .from("calendar_events")
      .select("id, title, description, category, starts_on, ends_on")
      .lte("starts_on", to)
      .gte("ends_on", from)
      .order("starts_on"),
    personal
      ? supabase
          .from("assignments")
          .select("id, title, due_at, class_id, course_classes(courses(code))")
          .eq("is_published", true)
          .gte("due_at", fromIso)
          .lte("due_at", toIso)
      : Promise.resolve({ data: [], error: null }),
    personal
      ? supabase
          .from("quizzes")
          .select("id, title, kind, closes_at, class_id, course_classes(courses(code))")
          .eq("is_published", true)
          .gte("closes_at", fromIso)
          .lte("closes_at", toIso)
      : Promise.resolve({ data: [], error: null }),
    personal
      ? supabase
          .from("advising_sessions")
          .select("id, starts_at, duration_minutes, location, student:profiles!student_id(full_name)")
          .gte("starts_at", fromIso)
          .lte("starts_at", toIso)
          .order("starts_at")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (advising.error) throw advising.error;
  if (events.error) throw events.error;
  if (assignments.error) throw assignments.error;
  if (quizzes.error) throw quizzes.error;

  const isDosen = profile.role === "dosen";
  const items: AgendaItem[] = [
    ...events.data.map((e) => ({
      id: e.id,
      title: e.title,
      kind: "event" as const,
      category: e.category,
      startsOn: e.starts_on,
      endsOn: e.ends_on,
      meta: e.description || undefined,
    })),
    ...assignments.data.map((a) => {
      const d = wibDate(Date.parse(a.due_at));
      return {
        id: a.id,
        title: a.title,
        kind: "tugas" as const,
        startsOn: d,
        endsOn: d,
        href: isDosen ? `/dosen/kelas/${a.class_id}/tugas/${a.id}` : `/mahasiswa/tugas/${a.id}`,
        meta: a.course_classes?.courses?.code ?? undefined,
      };
    }),
    ...quizzes.data.map((q) => {
      const d = wibDate(Date.parse(q.closes_at));
      return {
        id: q.id,
        title: q.title,
        kind: "kuis" as const,
        startsOn: d,
        endsOn: d,
        href: isDosen ? `/dosen/kelas/${q.class_id}/kuis/${q.id}` : `/mahasiswa/kuis/${q.id}`,
        meta: q.course_classes?.courses?.code ?? undefined,
      };
    }),
    ...advising.data.map((a) => {
      const d = wibDate(Date.parse(a.starts_at));
      return {
        id: a.id,
        title: isDosen
          ? `Perwalian · ${a.student?.full_name ?? "semua bimbingan"}`
          : "Perwalian dengan dosen PA",
        kind: "perwalian" as const,
        startsOn: d,
        endsOn: d,
        href: isDosen ? "/dosen/perwalian" : undefined,
        meta: `${formatTime(a.starts_at)} WIB · ${a.duration_minutes} menit · ${a.location}`,
      };
    }),
  ];

  return { ym, weeks, items, today: wibDate(nowMs) };
}
