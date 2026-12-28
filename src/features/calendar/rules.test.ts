import { describe, expect, it } from "vitest";

import {
  buildMonthGrid,
  eventSchema,
  gridRange,
  itemsOnDay,
  monthKey,
  parseMonth,
  shiftMonth,
  wibDate,
} from "./rules";

describe("calendar rules", () => {
  it("grid Desember 2026 dimulai Senin 30 Nov", () => {
    const g = buildMonthGrid({ year: 2026, month: 12 });
    expect(g[0]?.[0]).toEqual({ date: "2026-11-30", day: 30, inMonth: false });
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(g.flat().filter((d) => d.inMonth)).toHaveLength(31);
    expect(gridRange(g)).toEqual({ from: "2026-11-30", to: "2027-01-03" });
  });

  it("Februari 2027 tepat 4 minggu bila mulai Senin", () => {
    expect(buildMonthGrid({ year: 2027, month: 2 })).toHaveLength(4);
  });

  it("parse & geser bulan", () => {
    const now = Date.parse("2026-12-31T18:00:00Z"); // 1 Jan 2027 WIB
    expect(parseMonth(undefined, now)).toEqual({ year: 2027, month: 1 });
    expect(parseMonth("2026-13", now)).toEqual({ year: 2027, month: 1 });
    expect(parseMonth("2026-05", now)).toEqual({ year: 2026, month: 5 });
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(monthKey({ year: 2027, month: 3 })).toBe("2027-03");
    expect(wibDate(now)).toBe("2027-01-01");
  });

  it("agenda rentang tanggal", () => {
    const items = [
      { id: "1", title: "UAS", kind: "event" as const, startsOn: "2027-01-04", endsOn: "2027-01-15" },
    ];
    expect(itemsOnDay(items, "2027-01-10")).toHaveLength(1);
    expect(itemsOnDay(items, "2027-01-16")).toHaveLength(0);
  });

  it("validasi acara", () => {
    const base = { title: "Libur", category: "libur", startsOn: "2027-01-02", endsOn: "2027-01-01" };
    expect(eventSchema.safeParse(base).success).toBe(false);
    expect(eventSchema.safeParse({ ...base, endsOn: "2027-01-02" }).success).toBe(true);
  });
});
