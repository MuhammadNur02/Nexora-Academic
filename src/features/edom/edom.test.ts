import { describe, expect, it } from "vitest";

import { edomPredicate } from "./constants";
import { missingQuestions, submitEdomSchema } from "./schemas";

describe("missingQuestions", () => {
  it("butir kosong / di luar 1–5 / pecahan dianggap belum diisi", () =>
    expect(missingQuestions([1, 2, 3, 4], { "1": 5, "2": 0, "3": 3.5 })).toEqual([2, 3, 4]));
  it("semua terisi", () => expect(missingQuestions([1, 2], { "1": 1, "2": 5 })).toEqual([]));
});

describe("submitEdomSchema", () => {
  it("menolak skor 6", () =>
    expect(
      submitEdomSchema.safeParse({ classId: "6046ae2e-246b-43f0-98b6-e0c146ed2b42", scores: { "1": 6 } })
        .success,
    ).toBe(false));
});

describe("edomPredicate", () => {
  it("ambang predikat", () =>
    expect([4.6, 4.33, 3, 2, 1].map(edomPredicate)).toEqual([
      "Sangat baik",
      "Baik",
      "Cukup",
      "Kurang",
      "Sangat kurang",
    ]));
});
