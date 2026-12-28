import { describe, expect, it } from "vitest";

import { mapPostgrestError } from "./errors";

describe("mapPostgrestError", () => {
  it("meneruskan pesan bisnis dari RAISE EXCEPTION", () => {
    expect(mapPostgrestError({ code: "P0001", message: "Masa pengisian KRS ditutup" })).toBe(
      "Masa pengisian KRS ditutup",
    );
  });

  it("menyembunyikan detail pelanggaran RLS", () => {
    expect(
      mapPostgrestError({
        code: "42501",
        message: 'new row violates row-level security policy for table "krs"',
      }),
    ).toBe("Akses ditolak");
    expect(mapPostgrestError({ code: "42501", message: "Nilai sudah difinalisasi" })).toBe(
      "Nilai sudah difinalisasi",
    );
  });

  it("memetakan constraint umum", () => {
    expect(mapPostgrestError({ code: "23505", message: "duplicate key" })).toBe("Data sudah ada");
    expect(mapPostgrestError({ code: "PGRST116" })).toBe("Data tidak ditemukan");
  });

  it("fallback untuk error tak dikenal", () => {
    expect(mapPostgrestError(new Error("boom"))).toBe("Terjadi kesalahan. Silakan coba lagi.");
    expect(mapPostgrestError(null)).toBe("Terjadi kesalahan. Silakan coba lagi.");
  });
});
