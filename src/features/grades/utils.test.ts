import { describe, expect, it } from "vitest";

import { bestPerCourse, gpaTrend, graduationPredicate, weightedGpa, type GradeEntry } from "./utils";

const e = (
  periodCode: string,
  courseId: string,
  credits: number,
  gradePoint: number | null,
  isFinalized = true,
) => ({ periodCode, courseId, credits, gradePoint, isFinalized }) satisfies GradeEntry;

describe("IPS/IPK", () => {
  const data = [
    e("20241", "A", 3, 4),
    e("20241", "B", 2, 2), // IPS 1 = (12+4)/5 = 3.2
    e("20242", "B", 2, 3.5), // ulang B → terbaik 3.5
    e("20242", "C", 3, 3), // IPS 2 = (7+9)/5 = 3.2
    e("20251", "D", 3, 4, false), // belum final → diabaikan
  ];

  it("bobot SKS & pembulatan 2 desimal", () => {
    expect(weightedGpa([e("x", "A", 3, 4), e("x", "B", 2, 3)])).toBe(3.6);
    expect(weightedGpa([])).toBeNull();
  });
  it("mengulang: nilai terbaik dipakai, nilai belum final diabaikan", () => {
    const best = bestPerCourse(data);
    expect(best.map((b) => [b.courseId, b.gradePoint])).toEqual([
      ["A", 4],
      ["B", 3.5],
      ["C", 3],
    ]);
  });
  it("tren IPS & IPK kumulatif; semester tanpa nilai final dilewati", () => {
    expect(gpaTrend(data)).toEqual([
      { periodCode: "20241", ips: 3.2, ipk: 3.2 },
      // IPK = A4×3 + B3.5×2 + C3×3 = 12+7+9 = 28 / 8 = 3.5
      { periodCode: "20242", ips: 3.2, ipk: 3.5 },
    ]);
  });
});

describe("graduationPredicate", () => {
  it("ambang Permendikbud", () => {
    expect(graduationPredicate(3.51)).toBe("Pujian (Cum Laude)");
    expect(graduationPredicate(3.5)).toBe("Sangat Memuaskan");
    expect(graduationPredicate(3.01)).toBe("Sangat Memuaskan");
    expect(graduationPredicate(3.0)).toBe("Memuaskan");
    expect(graduationPredicate(2.76)).toBe("Memuaskan");
    expect(graduationPredicate(2.75)).toBeNull();
    expect(graduationPredicate(null)).toBeNull();
  });
});
