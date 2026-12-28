import { describe, expect, it } from "vitest";

import { describeLog } from "./labels";

describe("describeLog", () => {
  it("absensi manual menampilkan status lama → baru", () =>
    expect(describeLog("attendance.manual", { from: null, to: "alpha", note: "Tanpa kabar" }).detail).toBe(
      "Belum tercatat → Alpa · Tanpa kabar",
    ));
  it("legalisir ditolak bernada bahaya", () => {
    const d = describeLog("legalization.ditolak", { note: "Data tidak lengkap" });
    expect([d.label, d.tone, d.detail]).toEqual(["Legalisir: Ditolak", "danger", "Data tidak lengkap"]);
  });
  it("aksi tak dikenal ditampilkan apa adanya", () =>
    expect(describeLog("custom.thing", null)).toEqual({
      label: "custom.thing",
      detail: null,
      tone: "neutral",
    }));
});
