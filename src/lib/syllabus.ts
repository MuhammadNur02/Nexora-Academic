export type SyllabusItem = { meeting: number; topic: string };

/** `courses.syllabus` (jsonb) → daftar pertemuan bertopik yang valid, urut pertemuan. */
export function parseSyllabus(raw: unknown): SyllabusItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .flatMap((x) =>
      x && typeof x === "object" && "meeting" in x && "topic" in x && typeof x.topic === "string"
        ? [{ meeting: Number(x.meeting), topic: x.topic }]
        : [],
    )
    .filter((s) => Number.isInteger(s.meeting) && s.meeting >= 1 && s.meeting <= 16)
    .sort((a, b) => a.meeting - b.meeting);
}
