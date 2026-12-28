import { describe, expect, it } from "vitest";

import {
  academicRulesSchema,
  creditRulesProblem,
  gradeRanges,
  gradeScaleProblem,
  gradeScaleSchema,
} from "./rules";

const E = { letter: "E", minScore: 0, point: 0 };
const scale = [{ letter: "A", minScore: 85, point: 4 }, { letter: "B", minScore: 65, point: 3 }, E];

describe("gradeScaleProblem", () => {
  it("skala valid", () => expect(gradeScaleProblem(scale)).toBeNull());
  it("wajib ada tingkat 0", () =>
    expect(gradeScaleProblem(scale.filter((r) => r.minScore > 0))).toBe(
      "Harus ada tingkat dengan nilai minimum 0",
    ));
  it("huruf kembar ditolak", () =>
    expect(gradeScaleProblem([...scale, { letter: "A", minScore: 50, point: 2 }])).toBe(
      "Huruf tidak boleh kembar",
    ));
  it("bobot naik saat nilai turun ditolak (urutan input bebas)", () =>
    expect(
      gradeScaleProblem([
        E,
        { letter: "B", minScore: 65, point: 4 },
        { letter: "A", minScore: 85, point: 3 },
      ]),
    ).toBe("Bobot harus menurun mengikuti nilai minimum"));
  it("skema menormalkan huruf kecil", () => {
    const r = gradeScaleSchema.safeParse({ rows: [{ letter: " a ", minScore: "80", point: "4" }, E] });
    expect(r.success && r.data.rows[0]?.letter).toBe("A");
  });
});

describe("creditRulesProblem", () => {
  it("batas menurun valid", () =>
    expect(
      creditRulesProblem([
        { minIps: 3, maxCredits: 24 },
        { minIps: 0, maxCredits: 18 },
      ]),
    ).toBeNull());
  it("batas naik ditolak", () =>
    expect(
      creditRulesProblem([
        { minIps: 3, maxCredits: 18 },
        { minIps: 0, maxCredits: 24 },
      ]),
    ).toBe("Batas SKS harus menurun mengikuti IPS"));
  it("skema aturan menolak syarat hadir > 100", () =>
    expect(
      academicRulesSchema.safeParse({
        defaultMaxCredits: 20,
        examMinAttendance: 120,
        edomMinResponses: 3,
        creditRows: [{ minIps: 0, maxCredits: 20 }],
      }).success,
    ).toBe(false));
});

describe("gradeRanges", () => {
  it("rentang dari nilai tertinggi", () =>
    expect(gradeRanges(scale).map((r) => [r.letter, r.minScore, r.maxScore])).toEqual([
      ["A", 85, 100],
      ["B", 65, 84.99],
      ["E", 0, 64.99],
    ]));
});
