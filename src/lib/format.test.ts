import { describe, expect, it } from "vitest";

import {
  formatClock,
  formatDate,
  formatDateTime,
  formatFileSize,
  formatGpa,
  formatNumber,
  formatPercent,
} from "./format";

describe("format (locale id-ID, WIB)", () => {
  // 01:00 UTC = 08:00 WIB
  const instant = "2026-12-25T01:00:00Z";

  it("memformat tanggal & waktu dalam WIB", () => {
    expect(formatDateTime(instant)).toBe("25 Des 2026, 08.00");
    expect(formatDate(instant)).toBe("25 Des 2026");
  });

  it("memformat kolom time Postgres", () => {
    expect(formatClock("07:30:00")).toBe("07.30");
    expect(formatClock("13:05")).toBe("13.05");
  });

  it("memformat IPK dengan koma desimal", () => {
    expect(formatGpa(3.666)).toBe("3,67");
    expect(formatGpa(4)).toBe("4,00");
    expect(formatGpa(null)).toBe("–");
  });

  it("memformat angka, persen, dan ukuran file", () => {
    expect(formatNumber(1234567)).toBe("1.234.567");
    expect(formatPercent(0.873)).toBe("87%");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2.4 * 1024 * 1024)).toBe("2,4 MB");
  });
});
