import { describe, expect, it } from "vitest";

import {
  isMaterialPathOf,
  linkMaterialSchema,
  materialContentType,
  materialPath,
  validateMaterialFile,
  weightsSchema,
} from "./rules";

const CLASS = "11111111-1111-4111-8111-111111111111";
const ID = "22222222-2222-4222-8222-222222222222";

describe("materi file", () => {
  it("menerima PDF/PPTX/DOCX dalam batas 50 MB", () => {
    expect(validateMaterialFile({ name: "Bab 1.pdf", size: 1000, type: "application/pdf" })).toBeNull();
    expect(
      validateMaterialFile({
        name: "slide.pptx",
        size: 1000,
        type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      }),
    ).toBeNull();
  });
  it("menolak ekstensi lain, MIME palsu, dan ukuran berlebih", () => {
    expect(validateMaterialFile({ name: "virus.exe", size: 10, type: "" })).toMatch(/PDF/);
    expect(validateMaterialFile({ name: "a.pdf", size: 10, type: "text/html" })).toMatch(/tidak sesuai/);
    expect(validateMaterialFile({ name: "a.pdf", size: 51 * 1024 * 1024, type: "application/pdf" })).toMatch(
      /50 MB/,
    );
  });
  it("content-type kanonik bila browser tidak memberi MIME", () => {
    expect(materialContentType({ name: "a.docx", type: "" })).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
  });
  it("path materi milik kelas & pertemuan tertentu", () => {
    const p = materialPath(CLASS, 3, "Materi Bab 1 (rev).pdf", ID);
    expect(p.startsWith(`${CLASS}/3/${ID}-`)).toBe(true);
    expect(isMaterialPathOf(p, CLASS, 3)).toBe(true);
    expect(isMaterialPathOf(p, CLASS, 4)).toBe(false);
    expect(isMaterialPathOf(`${CLASS}/3/../x.pdf`, CLASS, 3)).toBe(false);
  });
});

describe("tautan materi", () => {
  it("hanya http/https", () => {
    const base = { classId: CLASS, meeting: 2, title: "Video", kind: "video" as const };
    expect(linkMaterialSchema.safeParse({ ...base, url: "https://youtu.be/abc" }).success).toBe(true);
    expect(linkMaterialSchema.safeParse({ ...base, url: "javascript:alert(1)" }).success).toBe(false);
    expect(linkMaterialSchema.safeParse({ ...base, url: "ftp://x.id/a" }).success).toBe(false);
  });
});

describe("bobot nilai", () => {
  it("total wajib 100", () => {
    expect(
      weightsSchema.safeParse({ classId: CLASS, assignment: 30, mid: 30, final: 30, attendance: 10 }).success,
    ).toBe(true);
    expect(
      weightsSchema.safeParse({ classId: CLASS, assignment: 25.5, mid: 30, final: 34.5, attendance: 10 })
        .success,
    ).toBe(true);
    expect(
      weightsSchema.safeParse({ classId: CLASS, assignment: 40, mid: 30, final: 30, attendance: 10 }).success,
    ).toBe(false);
  });
});
