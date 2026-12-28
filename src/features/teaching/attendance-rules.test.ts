import { describe, expect, it } from "vitest";

import { nextMeeting, openSessionSchema, sessionPhase } from "./attendance-rules";

describe("attendance control rules", () => {
  const now = Date.parse("2026-12-26T03:00:00Z");
  it("derives the session phase", () => {
    expect(sessionPhase({ expires_at: "2026-12-26T03:05:00Z", closed_at: null }, now)).toBe("open");
    expect(sessionPhase({ expires_at: "2026-12-26T02:55:00Z", closed_at: null }, now)).toBe("expired");
    expect(sessionPhase({ expires_at: "2026-12-26T03:05:00Z", closed_at: "2026-12-26T03:01:00Z" }, now)).toBe(
      "closed",
    );
  });
  it("suggests the first unopened meeting", () => {
    expect(nextMeeting([])).toBe(1);
    expect(nextMeeting([1, 2, 4])).toBe(3);
  });
  it("validates open-session input", () => {
    const base = { classId: "11111111-1111-4111-8111-111111111111", meeting: 3, minutes: 10 };
    expect(openSessionSchema.safeParse(base).success).toBe(true);
    expect(openSessionSchema.safeParse({ ...base, minutes: 0 }).success).toBe(false);
    expect(openSessionSchema.safeParse({ ...base, meeting: 17 }).success).toBe(false);
  });
});
