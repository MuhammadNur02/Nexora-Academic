import { describe, expect, it } from "vitest";

import { matchesSignature } from "./file-signature";

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...Buffer.from(p)] : p)));

describe("matchesSignature", () => {
  it("menerima format asli", () => {
    expect(matchesSignature("pdf", bytes("%PDF-1.7\n"))).toBe(true);
    expect(matchesSignature("PDF", bytes([0xef, 0xbb, 0xbf], "%PDF-1.4"))).toBe(true);
    expect(matchesSignature("docx", bytes([0x50, 0x4b, 0x03, 0x04, 0x14]))).toBe(true);
    expect(matchesSignature("zip", bytes([0x50, 0x4b, 0x05, 0x06]))).toBe(true);
    expect(matchesSignature("doc", bytes([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))).toBe(true);
    expect(matchesSignature("png", bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
    expect(matchesSignature("webp", bytes("RIFF", [0, 0, 0, 0], "WEBP"))).toBe(true);
  });

  it("menolak isi palsu & ekstensi tak dikenal", () => {
    expect(matchesSignature("pdf", bytes("MZ", [0x90, 0x00]))).toBe(false); // .exe → .pdf
    expect(matchesSignature("docx", bytes("%PDF-1.4"))).toBe(false);
    expect(matchesSignature("doc", bytes([0x50, 0x4b, 0x03, 0x04]))).toBe(false);
    expect(matchesSignature("pdf", new Uint8Array())).toBe(false);
    expect(matchesSignature("exe", bytes("MZ"))).toBe(false);
    expect(matchesSignature("jpg", bytes("<svg"))).toBe(false);
  });

  it("header PDF di luar 1024 byte pertama ditolak", () => {
    const junk = new Uint8Array(1100).fill(0x20);
    junk.set(Buffer.from("%PDF-"), 1050);
    expect(matchesSignature("pdf", junk)).toBe(false);
  });
});
