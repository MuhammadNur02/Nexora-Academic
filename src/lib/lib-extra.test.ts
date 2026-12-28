import { afterEach, describe, expect, it, vi } from "vitest";

import { downloadCsv } from "./csv";
import { mapPostgrestError, UserFacingError } from "./errors";
import { formatDueRelative, formatTime, greeting } from "./format";
import { DAYS, dayLabel, nowTimeWib, todayDay } from "./schedule";
import { parseSyllabus } from "./syllabus";
import { downloadXlsx } from "./xlsx";

/** T6.1.1 — melengkapi cakupan fungsi murni di src/lib. */
describe("format: waktu relatif & salam (WIB)", () => {
  const now = "2026-12-26T03:00:00Z"; // 10.00 WIB
  it("formatTime", () => expect(formatTime(now)).toBe("10.00"));
  it("formatDueRelative: menit / jam / hari, maju & lewat", () => {
    expect(formatDueRelative("2026-12-26T03:00:20Z", now)).toBe("1 menit lagi");
    expect(formatDueRelative("2026-12-26T03:45:00Z", now)).toBe("45 menit lagi");
    expect(formatDueRelative("2026-12-26T08:00:00Z", now)).toBe("5 jam lagi");
    expect(formatDueRelative("2026-12-29T03:00:00Z", now)).toBe("3 hari lagi");
    expect(formatDueRelative("2026-12-25T03:00:00Z", now)).toBe("lewat 1 hari");
  });
  it("greeting mengikuti jam WIB", () => {
    expect(greeting("2026-12-26T01:00:00Z")).toBe("Selamat pagi"); // 08 WIB
    expect(greeting("2026-12-26T06:00:00Z")).toBe("Selamat siang"); // 13
    expect(greeting("2026-12-26T09:00:00Z")).toBe("Selamat sore"); // 16
    expect(greeting("2026-12-26T13:00:00Z")).toBe("Selamat malam"); // 20
  });
});

describe("schedule", () => {
  it("todayDay: Senin–Sabtu, Minggu → null (zona WIB, bukan UTC)", () => {
    expect(todayDay(new Date("2026-12-28T01:00:00Z"))).toBe("senin");
    expect(todayDay(new Date("2026-12-26T20:00:00Z"))).toBeNull(); // Sabtu 20 UTC = Minggu 03 WIB
    expect(todayDay(new Date("2026-12-26T10:00:00Z"))).toBe("sabtu");
  });
  it("nowTimeWib & label hari", () => {
    expect(nowTimeWib(new Date("2026-12-26T00:30:15Z"))).toBe("07:30:15");
    expect(DAYS.map((d) => dayLabel[d])).toEqual(["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]);
  });
});

describe("parseSyllabus", () => {
  it("mengabaikan data tak valid & mengurutkan", () => {
    expect(parseSyllabus(null)).toEqual([]);
    expect(
      parseSyllabus([
        { meeting: 3, topic: "C" },
        { meeting: "1", topic: "A" },
        { meeting: 17, topic: "lebih" },
        { meeting: 2, topic: 5 },
        null,
        "x",
      ]),
    ).toEqual([
      { meeting: 1, topic: "A" },
      { meeting: 3, topic: "C" },
    ]);
  });
});

describe("mapPostgrestError", () => {
  it.each([
    [{ code: "42501", message: "new row violates row-level security" }, "Akses ditolak"],
    [{ code: "42501", message: "KRS sudah dikunci" }, "KRS sudah dikunci"],
    [{ code: "23505" }, "Data sudah ada"],
    [{ code: "23503" }, "Data masih digunakan atau referensinya tidak ditemukan"],
    [{ code: "23514" }, "Data tidak memenuhi aturan validasi"],
    [{ code: "22003" }, "Nilai di luar rentang yang diizinkan"],
    [{ code: "P0001", message: "Bentrok ruang" }, "Bentrok ruang"],
    [{ code: "P0002" }, "Permintaan tidak dapat diproses"],
    [{ code: "PGRST116" }, "Data tidak ditemukan"],
    [{ code: "XX000", message: "internal" }, "Terjadi kesalahan. Silakan coba lagi."],
    ["string", "Terjadi kesalahan. Silakan coba lagi."],
  ])("%j → %s", (err, msg) => expect(mapPostgrestError(err)).toBe(msg));
  it("UserFacingError", () => expect(new UserFacingError("x").name).toBe("UserFacingError"));
});

describe("unduhan di browser", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["csv", () => downloadCsv("nilai", "a,b"), "nilai.csv"],
    ["xlsx", () => downloadXlsx("nilai.xlsx", new Uint8Array([1, 2])), "nilai.xlsx"],
  ])("%s membuat tautan unduh & mencabut URL", (_k, run, name) => {
    vi.useFakeTimers();
    const create = vi.fn(() => "blob:x");
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe(name);
    });
    run();
    expect(click).toHaveBeenCalledOnce();
    expect(document.querySelector("a[download]")).toBeNull();
    vi.advanceTimersByTime(1000);
    expect(revoke).toHaveBeenCalledWith("blob:x");
    vi.useRealTimers();
  });
});
