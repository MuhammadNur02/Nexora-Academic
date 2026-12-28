import { describe, expect, it } from "vitest";

import { parseAdviseeFilter, reviewKrsSchema } from "./rules";

const id = "11111111-1111-4111-8111-111111111111";

describe("reviewKrsSchema", () => {
  it("approve without note is fine", () => {
    expect(reviewKrsSchema.safeParse({ krsId: id, approve: true }).success).toBe(true);
  });
  it("reject needs >= 10 chars (trimmed)", () => {
    expect(reviewKrsSchema.safeParse({ krsId: id, approve: false, note: "   kurang  " }).success).toBe(false);
    expect(
      reviewKrsSchema.safeParse({ krsId: id, approve: false, note: "Ambil ulang MK prasyarat" }).success,
    ).toBe(true);
  });
  it("parses filters defensively", () => {
    expect(parseAdviseeFilter("submitted")).toBe("submitted");
    expect(parseAdviseeFilter("x")).toBe("semua");
    expect(parseAdviseeFilter(undefined)).toBe("semua");
  });
});
