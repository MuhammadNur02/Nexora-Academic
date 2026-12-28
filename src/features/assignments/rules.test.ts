import { describe, expect, it } from "vitest";

import {
  formatExtensions,
  isOwnSubmissionPath,
  safeFileName,
  submissionPath,
  submissionWindow,
  uploadContentType,
  validateSubmissionFile,
} from "./rules";

const rules = { allowedExtensions: ["pdf", "docx", "zip"], maxFileMb: 10 };
const MB = 1024 * 1024;

describe("validateSubmissionFile", () => {
  it("menerima PDF valid", () => {
    expect(
      validateSubmissionFile({ name: "Tugas.PDF", size: 2 * MB, type: "application/pdf" }, rules),
    ).toBeNull();
  });
  it("menerima .docx tanpa MIME dari browser", () => {
    expect(validateSubmissionFile({ name: "a.docx", size: 10, type: "" }, rules)).toBeNull();
  });
  it("menolak .exe", () => {
    expect(
      validateSubmissionFile({ name: "virus.exe", size: 10, type: "application/x-msdownload" }, rules),
    ).toMatch(/Tipe file tidak diizinkan. Gunakan PDF, DOCX, atau ZIP/);
  });
  it("menolak ekstensi palsu (MIME tidak cocok)", () => {
    expect(
      validateSubmissionFile({ name: "virus.pdf", size: 10, type: "application/x-msdownload" }, rules),
    ).toMatch(/tidak sesuai/);
  });
  it("menolak file melebihi batas & file kosong", () => {
    expect(
      validateSubmissionFile({ name: "a.pdf", size: 10 * MB + 1, type: "application/pdf" }, rules),
    ).toMatch(/10 MB/);
    expect(validateSubmissionFile({ name: "a.pdf", size: 0, type: "application/pdf" }, rules)).toMatch(
      /kosong/,
    );
  });
});

describe("path & nama file", () => {
  it("membersihkan nama file", () => {
    expect(safeFileName("Tugas Ákhir (final)!!.PDF")).toBe("Tugas_Akhir_final.pdf");
    expect(safeFileName("../../etc/passwd")).toBe("passwd");
    expect(safeFileName("C:\\Users\\x\\laporan.pdf")).toBe("laporan.pdf");
  });
  it("membentuk & memverifikasi path milik sendiri", () => {
    const a = "11111111-1111-4111-8111-111111111111";
    const s = "22222222-2222-4222-8222-222222222222";
    const p = submissionPath(a, s, "laporan.pdf", 1_766_700_000_000);
    expect(p).toBe(`${a}/${s}/1766700000000-laporan.pdf`);
    expect(isOwnSubmissionPath(p, a, s)).toBe(true);
    expect(isOwnSubmissionPath(p, a, "33333333-3333-4333-8333-333333333333")).toBe(false);
    expect(isOwnSubmissionPath(`${a}/${s}/../x.pdf`, a, s)).toBe(false);
  });
  it("MIME kanonik saat browser kosong", () => {
    expect(uploadContentType({ name: "a.zip", size: 1, type: "" })).toBe("application/zip");
    expect(uploadContentType({ name: "a.zip", size: 1, type: "application/x-zip-compressed" })).toBe(
      "application/x-zip-compressed",
    );
  });
  it("format ekstensi", () => {
    expect(formatExtensions(["pdf"])).toBe("PDF");
    expect(formatExtensions(["pdf", "zip"])).toBe("PDF, atau ZIP");
  });
});

describe("submissionWindow", () => {
  const due = "2026-12-26T10:00:00Z";
  const before = Date.parse("2026-12-26T09:00:00Z");
  const after = Date.parse("2026-12-26T11:00:00Z");
  it("sebelum deadline → submitted", () => {
    expect(submissionWindow({ dueAt: due, allowLate: false }, "pending", before)).toEqual({
      canSubmit: true,
      willBeLate: false,
      reason: null,
    });
  });
  it("lewat deadline: late bila diizinkan, ditutup bila tidak", () => {
    expect(submissionWindow({ dueAt: due, allowLate: true }, "submitted", after).willBeLate).toBe(true);
    expect(submissionWindow({ dueAt: due, allowLate: false }, "pending", after).reason).toBe("closed");
  });
  it("sudah dinilai → terkunci", () => {
    expect(submissionWindow({ dueAt: due, allowLate: true }, "graded", before).reason).toBe("graded");
  });
});
