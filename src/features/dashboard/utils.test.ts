import { describe, expect, it } from "vitest";

import { attendanceSummary, classPhase, creditProgress, isOngoing, upcomingClasses, weekDays } from "./utils";

describe("isOngoing / classPhase", () => {
  it("batas awal inklusif, batas akhir eksklusif", () => {
    expect(isOngoing("08:00:00", "09:40:00", "08:00:00")).toBe(true);
    expect(isOngoing("08:00:00", "09:40:00", "09:40:00")).toBe(false);
    expect(classPhase("08:00:00", "09:40:00", "07:59:59")).toBe("upcoming");
    expect(classPhase("08:00:00", "09:40:00", "09:00:00")).toBe("ongoing");
    expect(classPhase("08:00:00", "09:40:00", "10:00:00")).toBe("done");
  });
});

describe("attendanceSummary", () => {
  it("rata-rata hanya dari kelas yang sudah terukur, urut terendah", () => {
    const r = attendanceSummary(
      [
        { classId: "a", label: "A", percent: 100 },
        { classId: "b", label: "B", percent: 60 },
        { classId: "c", label: "C", percent: null },
        { classId: "d", label: "D", percent: 70 },
      ],
      75,
    );
    expect(r.average).toBe(77);
    expect(r.measuredCount).toBe(3);
    expect(r.low.map((l) => l.classId)).toEqual(["b", "d"]);
  });
  it("semester baru: belum ada sesi", () => {
    expect(attendanceSummary([{ classId: "a", label: "A", percent: null }], 75)).toEqual({
      average: null,
      low: [],
      measuredCount: 0,
    });
  });
});

describe("creditProgress", () => {
  it("rasio dibatasi & total default 144", () => {
    expect(creditProgress(72, 144).ratio).toBe(0.5);
    expect(creditProgress(150, 144)).toMatchObject({ ratio: 1, remaining: 0 });
    expect(creditProgress(10, 0).total).toBe(144);
  });
});

describe("weekDays & upcomingClasses", () => {
  it("menyusun Senin–Sabtu pekan ini dan menandai hari ini", () => {
    const w = weekDays("2026-12-26", 6); // Sabtu
    expect(w.map((d) => d.dayNum)).toEqual([21, 22, 23, 24, 25, 26]);
    expect(w.at(-1)?.isToday).toBe(true);
  });

  it("pada hari Minggu menampilkan pekan berikutnya", () => {
    const w = weekDays("2026-12-27", 7);
    expect(w[0]?.date).toBe("2026-12-28");
    expect(w.some((d) => d.isToday)).toBe(false);
  });

  it("melewati bulan & tahun dengan benar", () => {
    expect(weekDays("2027-01-01", 5)[0]?.date).toBe("2026-12-28");
  });

  it("memindahkan kelas yang sudah lewat ke pekan depan, urut tanggal lalu jam", () => {
    const w = weekDays("2026-12-23", 3); // Rabu
    const list = upcomingClasses(
      [
        { id: "a", day: "senin" as const, start_time: "07:30:00" },
        { id: "b", day: "kamis" as const, start_time: "10:00:00" },
        { id: "c", day: "rabu" as const, start_time: "08:00:00" },
        { id: "d", day: "kamis" as const, start_time: "07:30:00" },
      ],
      w,
    );
    expect(list.map((c) => `${c.id}:${c.date}:${c.nextWeek}`)).toEqual([
      "d:2026-12-24:false",
      "b:2026-12-24:false",
      "a:2026-12-28:true",
    ]);
  });
});
