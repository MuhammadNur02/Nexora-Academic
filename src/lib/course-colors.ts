/**
 * Warna identitas mata kuliah (token `--course-1..7`, divalidasi validate_palette untuk terang &
 * gelap). Warna mengikuti mata kuliah (urut kode MK), bukan peringkatnya, dan selalu didampingi nama
 * MK sehingga identitas tidak bergantung pada warna saja. Mata kuliah ke-8 dst. memakai warna netral.
 */
const TONES = [
  {
    dot: "bg-course-1",
    text: "text-course-1",
    soft: "bg-course-1/10",
    track: "bg-course-1/20",
    border: "border-course-1",
    stroke: "stroke-course-1",
  },
  {
    dot: "bg-course-2",
    text: "text-course-2",
    soft: "bg-course-2/10",
    track: "bg-course-2/20",
    border: "border-course-2",
    stroke: "stroke-course-2",
  },
  {
    dot: "bg-course-3",
    text: "text-course-3",
    soft: "bg-course-3/10",
    track: "bg-course-3/20",
    border: "border-course-3",
    stroke: "stroke-course-3",
  },
  {
    dot: "bg-course-4",
    text: "text-course-4",
    soft: "bg-course-4/10",
    track: "bg-course-4/20",
    border: "border-course-4",
    stroke: "stroke-course-4",
  },
  {
    dot: "bg-course-5",
    text: "text-course-5",
    soft: "bg-course-5/10",
    track: "bg-course-5/20",
    border: "border-course-5",
    stroke: "stroke-course-5",
  },
  {
    dot: "bg-course-6",
    text: "text-course-6",
    soft: "bg-course-6/10",
    track: "bg-course-6/20",
    border: "border-course-6",
    stroke: "stroke-course-6",
  },
  {
    dot: "bg-course-7",
    text: "text-course-7",
    soft: "bg-course-7/10",
    track: "bg-course-7/20",
    border: "border-course-7",
    stroke: "stroke-course-7",
  },
] as const;

const NEUTRAL = {
  dot: "bg-muted-foreground",
  text: "text-muted-foreground",
  soft: "bg-muted",
  track: "bg-muted",
  border: "border-border-strong",
  stroke: "stroke-muted-foreground",
} as const;

export type CourseTone = {
  dot: string;
  text: string;
  soft: string;
  track: string;
  border: string;
  stroke: string;
};

/** Peta kode MK → warna, stabil untuk satu daftar mata kuliah (diurutkan kode). */
export function courseToneMap(codes: Iterable<string>): (code: string | null | undefined) => CourseTone {
  const sorted = [...new Set(codes)].sort((a, b) => a.localeCompare(b));
  const index = new Map(sorted.map((c, i) => [c, i] as const));
  return (code) => {
    const i = code == null ? undefined : index.get(code);
    return i === undefined ? NEUTRAL : (TONES[i] ?? NEUTRAL);
  };
}
