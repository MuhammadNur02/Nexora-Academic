import { describe, expect, it } from "vitest";

import {
  avatarPath,
  changePasswordSchema,
  isOwnAvatarPath,
  phoneSchema,
  validateAvatarFile,
} from "./schemas";

const UID = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

describe("phoneSchema", () => {
  it("menerima nomor valid dan string kosong (hapus)", () => {
    expect(phoneSchema.safeParse({ phone: "+62 812-3456-7890" }).success).toBe(true);
    expect(phoneSchema.safeParse({ phone: "  " }).data?.phone).toBe("");
  });
  it("menolak huruf atau terlalu pendek", () => {
    expect(phoneSchema.safeParse({ phone: "0812abc" }).success).toBe(false);
    expect(phoneSchema.safeParse({ phone: "12345" }).success).toBe(false);
  });
});

describe("changePasswordSchema", () => {
  const base = { current: "Lama12345", password: "Baru12345", confirm: "Baru12345" };
  it("valid bila baru ≠ lama dan konfirmasi sama", () => {
    expect(changePasswordSchema.safeParse(base).success).toBe(true);
  });
  it("menolak password baru yang sama dengan lama", () => {
    const r = changePasswordSchema.safeParse({ ...base, password: "Lama12345", confirm: "Lama12345" });
    expect(r.success).toBe(false);
  });
  it("menolak konfirmasi berbeda & password lemah", () => {
    expect(changePasswordSchema.safeParse({ ...base, confirm: "Baru99999" }).success).toBe(false);
    expect(
      changePasswordSchema.safeParse({ ...base, password: "abcdefgh", confirm: "abcdefgh" }).success,
    ).toBe(false);
  });
});

describe("avatar", () => {
  it("validasi tipe & ukuran", () => {
    expect(validateAvatarFile({ size: 1000, type: "image/png" })).toBeNull();
    expect(validateAvatarFile({ size: 1000, type: "image/svg+xml" })).toMatch(/PNG/);
    expect(validateAvatarFile({ size: 3 * 1024 * 1024, type: "image/jpeg" })).toMatch(/2 MB/);
    expect(validateAvatarFile({ size: 0, type: "image/webp" })).toMatch(/kosong/);
  });
  it("path milik sendiri saja", () => {
    const p = avatarPath(UID, "image/jpeg", 1766700000000);
    expect(p).toBe(`${UID}/1766700000000.jpg`);
    expect(isOwnAvatarPath(p, UID)).toBe(true);
    expect(isOwnAvatarPath(p, OTHER)).toBe(false);
    expect(isOwnAvatarPath(`${UID}/../${OTHER}/1.png`, UID)).toBe(false);
    expect(isOwnAvatarPath(`${UID}/1766700000000.svg`, UID)).toBe(false);
  });
});
