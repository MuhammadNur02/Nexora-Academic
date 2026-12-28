import { describe, expect, it } from "vitest";

import {
  checkCreditLimit,
  clashingClassIds,
  detectScheduleClash,
  splitServerErrors,
  type KrsSlot,
} from "./utils";

const slot = (over: Partial<KrsSlot> & Pick<KrsSlot, "classId">): KrsSlot => ({
  courseId: over.classId,
  courseName: `MK ${over.classId}`,
  credits: 3,
  day: "senin",
  startTime: "07:30:00",
  endTime: "10:00:00",
  ...over,
});

describe("detectScheduleClash", () => {
  it("mendeteksi irisan waktu di hari yang sama", () => {
    const pairs = detectScheduleClash([
      slot({ classId: "a" }),
      slot({ classId: "b", startTime: "08:00:00", endTime: "10:30:00" }),
    ]);
    expect(pairs).toHaveLength(1);
    expect(pairs[0]?.kind).toBe("schedule");
  });

  it("batas waktu bersentuhan tidak dianggap bentrok", () => {
    expect(
      detectScheduleClash([
        slot({ classId: "a" }),
        slot({ classId: "b", startTime: "10:00:00", endTime: "12:00:00" }),
      ]),
    ).toEqual([]);
  });

  it("hari berbeda tidak bentrok", () => {
    expect(detectScheduleClash([slot({ classId: "a" }), slot({ classId: "b", day: "selasa" })])).toEqual([]);
  });

  it("MK sama di dua kelas ditandai duplicate walau jadwal berbeda", () => {
    const pairs = detectScheduleClash([
      slot({ classId: "a", courseId: "x" }),
      slot({ classId: "b", courseId: "x", day: "rabu" }),
    ]);
    expect(pairs.map((p) => p.kind)).toEqual(["duplicate"]);
  });

  it("clashingClassIds mengumpulkan semua kelas yang terlibat", () => {
    const ids = clashingClassIds(
      detectScheduleClash([
        slot({ classId: "a" }),
        slot({ classId: "b" }),
        slot({ classId: "c", day: "kamis" }),
      ]),
    );
    expect([...ids].sort()).toEqual(["a", "b"]);
  });
});

describe("checkCreditLimit", () => {
  it("menghitung total & sisa", () => {
    expect(checkCreditLimit([{ credits: 3 }, { credits: 2 }], 24)).toEqual({
      total: 5,
      max: 24,
      remaining: 19,
      exceeded: false,
    });
  });
  it("menandai kelebihan SKS", () => {
    expect(checkCreditLimit([{ credits: 20 }, { credits: 6 }], 24).exceeded).toBe(true);
  });
});

it("splitServerErrors memecah pesan validate_krs", () => {
  expect(splitServerErrors("Bentrok jadwal hari Senin: A dan B; Kuota kelas C penuh")).toEqual([
    "Bentrok jadwal hari Senin: A dan B",
    "Kuota kelas C penuh",
  ]);
});
