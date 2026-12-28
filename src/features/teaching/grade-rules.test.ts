import { describe, expect, it } from "vitest";

import { mapGradeImport, parseScore } from "./grade-rules";

describe("parseScore", () => {
  it("accepts comma/dot decimals and blanks", () => {
    expect(parseScore("85,5")).toEqual({ ok: true, value: 85.5 });
    expect(parseScore(" 100 ")).toEqual({ ok: true, value: 100 });
    expect(parseScore("")).toEqual({ ok: true, value: null });
  });
  it("rejects out of range and garbage", () => {
    expect(parseScore("101").ok).toBe(false);
    expect(parseScore("-1").ok).toBe(false);
    expect(parseScore("8a").ok).toBe(false);
    expect(parseScore("80.123").ok).toBe(false);
  });
});

describe("mapGradeImport", () => {
  const nims = new Set(["2023001", "2023002"]);
  it("maps header aliases and values", () => {
    const r = mapGradeImport(
      [
        ["NIM", "Nama", "UTS", "UAS"],
        ["2023001", "Rina", "80", "85,5"],
        ["2023002", "Bima", "", "70"],
      ],
      nims,
    );
    expect(r.errors).toEqual([]);
    expect(r.fields).toEqual(["mid", "final"]);
    expect(r.rows).toEqual([
      { nim: "2023001", line: 2, mid: 80, final: 85.5 },
      { nim: "2023002", line: 3, mid: null, final: 70 },
    ]);
  });
  it("reports unknown NIM, duplicates and bad values per line", () => {
    const r = mapGradeImport(
      [
        ["nim", "uas"],
        ["9999", "80"],
        ["2023001", "abc"],
        ["2023002", "90"],
        ["2023002", "91"],
      ],
      nims,
    );
    expect(r.rows).toHaveLength(1);
    expect(r.errors.map((e) => e.line)).toEqual([2, 3, 5]);
  });
  it("requires NIM and a score column", () => {
    expect(mapGradeImport([["Nama", "UTS"]], nims).errors[0]?.line).toBe(1);
    expect(mapGradeImport([["NIM", "Nama"]], nims).errors).toHaveLength(1);
  });
});
