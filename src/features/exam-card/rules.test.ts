import { describe, expect, it } from "vitest";

import { countsTowardExam, defaultExam, examCardNumber, examEligibility, type MeetingRecord } from "./rules";

const rec = (meeting: number, status: MeetingRecord["status"], closed = true): MeetingRecord => ({
  meeting,
  closed,
  status,
});

describe("countsTowardExam", () => {
  it("UTS menghitung pertemuan 1–7 saja", () => {
    expect([1, 7, 8, 9].map((m) => countsTowardExam("uts", m))).toEqual([true, true, false, false]);
  });
  it("UAS menghitung 1–15 tanpa pertemuan UTS", () => {
    expect([1, 8, 9, 15, 16].map((m) => countsTowardExam("uas", m))).toEqual([
      true,
      false,
      true,
      true,
      false,
    ]);
  });
});

describe("examEligibility", () => {
  it("izin & sakit dihitung hadir, alpa tidak; sesi terbuka diabaikan", () => {
    const r = examEligibility(
      [rec(1, "hadir"), rec(2, "izin"), rec(3, "sakit"), rec(4, "alpha"), rec(5, null, false)],
      "uts",
      75,
    );
    expect(r).toEqual({ held: 4, present: 3, percent: 75, eligible: true });
  });
  it("di bawah ambang → tidak layak", () => {
    const r = examEligibility([rec(1, "hadir"), rec(2, "alpha"), rec(3, "alpha")], "uas", 75);
    expect(r.eligible).toBe(false);
    expect(r.percent).toBe(33);
  });
  it("sesi tertutup tanpa catatan = alpa", () => {
    expect(examEligibility([rec(1, null), rec(2, "hadir")], "uas", 75).percent).toBe(50);
  });
  it("tanpa sesi tercatat → layak", () => {
    expect(examEligibility([], "uts", 75)).toEqual({ held: 0, present: 0, percent: null, eligible: true });
  });
  it("pertemuan UTS tidak memengaruhi kelayakan UAS", () => {
    expect(examEligibility([rec(1, "hadir"), rec(8, "alpha")], "uas", 75).percent).toBe(100);
  });
});

describe("examCardNumber", () => {
  it("memakai 6 digit akhir NIM", () => {
    expect(examCardNumber("20261", "uas", "2454010001")).toBe("20261-UAS-010001");
  });
});

describe("defaultExam", () => {
  const start = "2026-09-21";
  it("minggu awal → UTS", () => {
    expect(defaultExam(start, new Date("2026-10-01T10:00:00+07:00").getTime())).toBe("uts");
  });
  it("setelah 8 minggu → UAS", () => {
    expect(defaultExam(start, new Date("2026-12-28T10:00:00+07:00").getTime())).toBe("uas");
  });
});
