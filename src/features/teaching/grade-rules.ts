import { z } from "zod";

/** Komponen nilai yang diisi dosen. "assignment" hanya lewat override. */
export const GRADE_FIELDS = ["assignment", "mid", "final"] as const;
export type GradeField = (typeof GRADE_FIELDS)[number];

export const GRADE_FIELD_LABEL: Record<GradeField, string> = {
  assignment: "Tugas",
  mid: "UTS",
  final: "UAS",
};

export type ParsedScore = { ok: true; value: number | null } | { ok: false; error: string };

/** "85,5" / "85.5" / "" → angka 0–100 (2 desimal) atau null (kosongkan). */
export function parseScore(raw: string): ParsedScore {
  const s = raw.trim().replace(",", ".");
  if (s === "" || s === "-") return { ok: true, value: null };
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s))
    return { ok: false, error: "Nilai harus angka 0–100 (maks. 2 desimal)" };
  const n = Number(s);
  if (n < 0 || n > 100) return { ok: false, error: "Nilai harus antara 0 dan 100" };
  return { ok: true, value: n };
}

const scoreValue = z.union([z.number().min(0).max(100), z.null()]).optional();

export const gradeUpdateSchema = z.object({
  classId: z.uuid(),
  items: z
    .array(
      z.object({
        gradeId: z.uuid(),
        assignment: scoreValue,
        mid: scoreValue,
        final: scoreValue,
      }),
    )
    .min(1)
    .max(300),
});
export type GradeUpdateItem = z.infer<typeof gradeUpdateSchema>["items"][number];

const HEADER_ALIASES: Record<GradeField | "nim", readonly string[]> = {
  nim: ["nim", "npm", "no induk"],
  mid: ["uts", "mid", "nilai uts", "ujian tengah semester"],
  final: ["uas", "final", "nilai uas", "ujian akhir semester"],
  assignment: ["tugas", "nilai tugas", "assignment"],
};

export type ImportRow = { nim: string; line: number } & Partial<Record<GradeField, number | null>>;
export type ImportResult = {
  rows: ImportRow[];
  errors: { line: number; message: string }[];
  fields: GradeField[];
};

/** CSV impor nilai: baris header wajib memuat NIM + minimal satu kolom UTS/UAS/Tugas. */
export function mapGradeImport(table: string[][], knownNims: ReadonlySet<string>): ImportResult {
  const [header, ...body] = table;
  const errors: ImportResult["errors"] = [];
  if (!header) return { rows: [], errors: [{ line: 1, message: "File kosong" }], fields: [] };
  const norm = header.map((h) => h.trim().toLowerCase());
  const idx = (k: keyof typeof HEADER_ALIASES) => norm.findIndex((h) => HEADER_ALIASES[k].includes(h));
  const nimCol = idx("nim");
  const cols = GRADE_FIELDS.map((f) => [f, idx(f)] as const).filter(([, i]) => i >= 0);
  if (nimCol < 0 || cols.length === 0) {
    return {
      rows: [],
      errors: [{ line: 1, message: "Header harus memuat kolom NIM dan minimal satu dari UTS, UAS, Tugas" }],
      fields: [],
    };
  }
  const rows: ImportRow[] = [];
  const seen = new Set<string>();
  body.forEach((r, i) => {
    const line = i + 2;
    const nim = (r[nimCol] ?? "").trim();
    if (!nim) return;
    if (!knownNims.has(nim)) {
      errors.push({ line, message: `NIM ${nim} bukan peserta kelas ini` });
      return;
    }
    if (seen.has(nim)) {
      errors.push({ line, message: `NIM ${nim} muncul lebih dari sekali` });
      return;
    }
    seen.add(nim);
    const row: ImportRow = { nim, line };
    for (const [f, c] of cols) {
      const p = parseScore(r[c] ?? "");
      if (!p.ok) {
        errors.push({ line, message: `${GRADE_FIELD_LABEL[f]}: ${p.error}` });
        return;
      }
      row[f] = p.value;
    }
    rows.push(row);
  });
  return { rows, errors, fields: cols.map(([f]) => f) };
}
