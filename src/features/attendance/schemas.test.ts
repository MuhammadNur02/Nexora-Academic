import { describe, expect, it } from "vitest";

import { checkInSchema, parseTokenFromScan, TOKEN_ALPHABET, TOKEN_PATTERN } from "./schemas";

describe("parseTokenFromScan", () => {
  it("membaca token dari URL QR", () => {
    expect(parseTokenFromScan("https://nexora.ac.id/mahasiswa/absensi/check-in?token=ab3k9z")).toBe("AB3K9Z");
  });
  it("menerima token mentah", () => {
    expect(parseTokenFromScan("  QW7RTY ")).toBe("QW7RTY");
  });
  it("menolak karakter ambigu (0/O/1/I) dan panjang salah", () => {
    expect(parseTokenFromScan("AB0K9Z")).toBeNull();
    expect(parseTokenFromScan("ABCDE")).toBeNull();
    expect(parseTokenFromScan("https://contoh.id/?q=1")).toBeNull();
  });
});

describe("checkInSchema", () => {
  it("menormalkan huruf kecil", () => {
    expect(checkInSchema.parse({ token: "ab3k9z", method: "token" }).token).toBe("AB3K9Z");
  });
  it("menolak token tidak valid", () => {
    expect(checkInSchema.safeParse({ token: "12", method: "token" }).success).toBe(false);
  });
});

describe("TOKEN_PATTERN (input-otp)", () => {
  const re = new RegExp(TOKEN_PATTERN);
  it("menerima seluruh alfabet token, huruf besar maupun kecil", () => {
    expect(re.test(TOKEN_ALPHABET)).toBe(true);
    expect(re.test(TOKEN_ALPHABET.toLowerCase())).toBe(true);
  });
  it("menolak karakter ambigu", () => {
    for (const c of ["0", "O", "o", "1", "I", "i", "-"]) expect(re.test(c)).toBe(false);
  });
});
