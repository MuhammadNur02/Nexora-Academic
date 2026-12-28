import { describe, expect, it } from "vitest";

import { assignmentFormSchema, fromWibInput, toWibInput, zipEntryName } from "./assignment-rules";

const base = {
  classId: "11111111-1111-4111-8111-111111111111",
  title: "Tugas 1",
  instructions: "Kerjakan soal 1 sampai 5.",
  meeting: 3,
  dueAt: "2026-12-30T23:59",
  maxScore: 100,
  weight: 1,
  allowedExtensions: ["pdf"],
  maxFileMb: 10,
  allowLate: true,
  isPublished: true,
};

describe("WIB datetime", () => {
  it("converts datetime-local WIB to UTC and back", () => {
    expect(fromWibInput("2026-12-30T23:59")).toBe("2026-12-30T16:59:00.000Z");
    expect(toWibInput("2026-12-30T16:59:00.000Z")).toBe("2026-12-30T23:59");
    expect(fromWibInput("2026-12-30")).toBeNull();
  });
});

describe("assignmentFormSchema", () => {
  it("accepts a valid assignment", () => {
    expect(assignmentFormSchema.safeParse(base).success).toBe(true);
    expect(assignmentFormSchema.safeParse({ ...base, meeting: null }).success).toBe(true);
  });
  it("rejects unknown extensions, empty list and oversize files", () => {
    expect(assignmentFormSchema.safeParse({ ...base, allowedExtensions: ["exe"] }).success).toBe(false);
    expect(assignmentFormSchema.safeParse({ ...base, allowedExtensions: [] }).success).toBe(false);
    expect(assignmentFormSchema.safeParse({ ...base, maxFileMb: 51 }).success).toBe(false);
    expect(assignmentFormSchema.safeParse({ ...base, dueAt: "" }).success).toBe(false);
  });
});

describe("zipEntryName", () => {
  it("sanitises and de-duplicates", () => {
    const taken = new Set<string>();
    expect(zipEntryName("2023001", "Rina Ayu", "Laporan akhir.pdf", taken)).toBe(
      "2023001_Rina_Ayu_Laporan_akhir.pdf",
    );
    expect(zipEntryName("2023001", "Rina Ayu", "Laporan akhir.pdf", taken)).toBe(
      "2023001_Rina_Ayu_Laporan_akhir_2.pdf",
    );
    expect(zipEntryName("1", "../../etc", "a/b.pdf", taken)).not.toMatch(/[/\\]/);
  });
});
