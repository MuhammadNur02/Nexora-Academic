import { describe, expect, it } from "vitest";

import { greetingName } from "./names";

describe("greetingName", () => {
  it("memakai nama panggilan bila ada", () => {
    expect(greetingName("Muhammad Nurrahman Juliansyah", "Julian")).toBe("Julian");
  });
  it("gelar depan + nama depan, tanpa gelar belakang", () => {
    expect(greetingName("Dr. Arif Wicaksono, M.Kom.")).toBe("Dr. Arif");
    expect(greetingName("Prof. Dr. Endah Purwaningsih, M.Pd.")).toBe("Prof. Dr. Endah");
  });
  it("tanpa gelar → nama depan; nama panggilan kosong diabaikan", () => {
    expect(greetingName("Bagus Prasetyo, S.Kom., M.Cs.", "  ")).toBe("Bagus");
  });
});
