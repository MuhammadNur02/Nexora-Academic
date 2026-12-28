import { describe, expect, it } from "vitest";

import { loginSchema, safeNextPath } from "./schemas";

describe("safeNextPath", () => {
  it("menerima path internal", () => {
    expect(safeNextPath("/mahasiswa/krs")).toBe("/mahasiswa/krs");
    expect(safeNextPath("/dosen?tab=1")).toBe("/dosen?tab=1");
  });

  it("menolak open redirect & nilai kosong", () => {
    expect(safeNextPath("https://evil.example")).toBeNull();
    expect(safeNextPath("//evil.example")).toBeNull();
    expect(safeNextPath("/\\evil.example")).toBeNull();
    expect(safeNextPath("/login")).toBeNull();
    expect(safeNextPath(undefined)).toBeNull();
  });
});

describe("loginSchema", () => {
  it("menormalkan email", () => {
    const r = loginSchema.parse({ email: "  Mahasiswa.Demo@Nexora.ac.id ", password: "Nexora2026!" });
    expect(r.email).toBe("mahasiswa.demo@nexora.ac.id");
  });

  it("menolak password pendek dengan pesan Indonesia", () => {
    const r = loginSchema.safeParse({ email: "a@b.co", password: "123" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Password minimal 8 karakter");
  });
});
