import { describe, expect, it } from "vitest";

import { nextClassId, nextSessionLabel, semesterWeek, todayDay } from "./schedule";

describe("semesterWeek", () => {
  const start = "2026-10-26"; // Senin
  it("minggu pertama pada hari mulai (WIB)", () => {
    expect(semesterWeek(start, Date.parse("2026-10-26T00:30:00+07:00"))).toBe(1);
  });
  it("minggu ke-9 setelah 8 minggu", () => {
    expect(semesterWeek(start, Date.parse("2026-12-26T10:00:00+07:00"))).toBe(9);
  });
  it("dibatasi 16 dan null sebelum mulai / tidak valid", () => {
    expect(semesterWeek(start, Date.parse("2027-06-01T00:00:00+07:00"))).toBe(16);
    expect(semesterWeek(start, Date.parse("2026-10-01T00:00:00+07:00"))).toBeNull();
    expect(semesterWeek("bukan-tanggal", 0)).toBeNull();
  });
});

describe("todayDay", () => {
  it("Minggu → null, Senin → senin (WIB)", () => {
    expect(todayDay(new Date("2026-12-27T03:00:00Z"))).toBeNull();
    expect(todayDay(new Date("2026-12-28T03:00:00Z"))).toBe("senin");
  });
});

describe("nextClassId", () => {
  const classes = [
    { id: "sen", day: "senin" as const, startTime: "07:30:00", endTime: "10:00:00" },
    { id: "rab", day: "rabu" as const, startTime: "10:00:00", endTime: "12:30:00" },
    { id: "sab", day: "sabtu" as const, startTime: "08:00:00", endTime: "09:40:00" },
  ];
  it("memilih kelas terdekat setelah sekarang", () => {
    expect(nextClassId(classes, 1, "11:00:00")).toBe("rab");
  });
  it("kelas yang sedang berlangsung dianggap berikutnya", () => {
    expect(nextClassId(classes, 3, "11:00:00")).toBe("rab");
  });
  it("Minggu berputar ke Senin pekan depan", () => {
    expect(nextClassId(classes, 7, "09:00:00")).toBe("sen");
  });
  it("kosong → null", () => {
    expect(nextClassId([], 1, "08:00:00")).toBeNull();
  });
});

describe("nextSessionLabel", () => {
  const senin = { day: "senin", startTime: "07:30:00", endTime: "10:00:00" } as const;
  const kamis = { day: "kamis", startTime: "13:00:00", endTime: "15:30:00" } as const;
  // 28 Des 2026 = Senin
  it("hari ini bila kelas belum selesai", () => {
    expect(nextSessionLabel(senin, Date.parse("2026-12-28T06:00:00+07:00"))).toBe("Hari ini · 07.30");
    expect(nextSessionLabel(senin, Date.parse("2026-12-28T09:00:00+07:00"))).toBe("Hari ini · 07.30");
  });
  it("pekan depan bila kelas hari ini sudah lewat / harinya sudah lewat", () => {
    expect(nextSessionLabel(senin, Date.parse("2026-12-28T11:00:00+07:00"))).toBe("Senin depan · 07.30");
    expect(nextSessionLabel(senin, Date.parse("2026-12-31T08:00:00+07:00"))).toBe("Senin depan · 07.30");
  });
  it("besok dan nama hari dalam pekan yang sama", () => {
    expect(nextSessionLabel(kamis, Date.parse("2026-12-30T08:00:00+07:00"))).toBe("Besok · 13.00");
    expect(nextSessionLabel(kamis, Date.parse("2026-12-28T08:00:00+07:00"))).toBe("Kamis · 13.00");
  });
  it("Minggu → Senin dihitung besok", () => {
    expect(nextSessionLabel(senin, Date.parse("2027-01-03T08:00:00+07:00"))).toBe("Besok · 07.30");
  });
});
