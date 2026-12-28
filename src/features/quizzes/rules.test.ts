import { describe, expect, it } from "vitest";

import {
  formatCountdown,
  isAnswered,
  normalizeOptions,
  questionSchema,
  quizFormSchema,
  quizWindow,
  studentQuizState,
  toHundred,
} from "./rules";

const Q = { opensAt: "2027-01-04T01:00:00.000Z", closesAt: "2027-01-04T03:00:00.000Z" };
const at = (iso: string) => Date.parse(iso);
const QUIZ_ID = "8f9c2a3e-1b4d-4c5e-9f6a-7b8c9d0e1f2a";

describe("quizWindow & studentQuizState", () => {
  it("membedakan belum dibuka, terbuka, ditutup", () => {
    expect(quizWindow(Q, at("2027-01-04T00:59:59Z"))).toBe("upcoming");
    expect(quizWindow(Q, at("2027-01-04T01:00:00Z"))).toBe("open");
    expect(quizWindow(Q, at("2027-01-04T03:00:00Z"))).toBe("closed");
  });

  it("status mahasiswa mengikuti pengerjaan", () => {
    const now = at("2027-01-04T02:00:00Z");
    expect(studentQuizState(Q, null, now)).toBe("available");
    expect(studentQuizState(Q, null, at("2027-01-04T04:00:00Z"))).toBe("missed");
    expect(studentQuizState(Q, null, at("2027-01-03T00:00:00Z"))).toBe("upcoming");
    expect(studentQuizState(Q, { status: "in_progress", deadlineAt: "2027-01-04T02:30:00Z" }, now)).toBe(
      "in_progress",
    );
    expect(studentQuizState(Q, { status: "in_progress", deadlineAt: "2027-01-04T01:30:00Z" }, now)).toBe(
      "submitted",
    );
    expect(studentQuizState(Q, { status: "submitted", deadlineAt: "2027-01-04T02:30:00Z" }, now)).toBe(
      "submitted",
    );
  });
});

describe("helper tampilan", () => {
  it("format hitung mundur", () => {
    expect(formatCountdown(65_000)).toBe("01:05");
    expect(formatCountdown(3_725_000)).toBe("1:02:05");
    expect(formatCountdown(-5)).toBe("00:00");
  });

  it("menentukan soal terjawab", () => {
    expect(isAnswered("mcq", { choice: 0, essay: null })).toBe(true);
    expect(isAnswered("mcq", { choice: null, essay: null })).toBe(false);
    expect(isAnswered("essay", { choice: null, essay: "  " })).toBe(false);
    expect(isAnswered("essay", { choice: null, essay: "jawab" })).toBe(true);
    expect(isAnswered("true_false", undefined)).toBe(false);
  });

  it("skala 0–100 dibatasi skor maksimal", () => {
    expect(toHundred(11, 16)).toBe(68.75);
    expect(toHundred(20, 16)).toBe(100);
    expect(toHundred(5, 0)).toBe(0);
  });

  it("opsi dinormalisasi per jenis soal", () => {
    expect(normalizeOptions("true_false", ["x"])).toEqual(["Benar", "Salah"]);
    expect(normalizeOptions("essay", ["x"])).toEqual([]);
    expect(normalizeOptions("mcq", [" a ", "b"])).toEqual(["a", "b"]);
  });
});

describe("skema", () => {
  const base = {
    classId: QUIZ_ID,
    kind: "kuis",
    title: "Kuis 1",
    description: "",
    opensAt: "2027-01-04T08:00",
    closesAt: "2027-01-04T10:00",
    durationMinutes: "30",
    shuffleQuestions: true,
    showScore: false,
  };

  it("kuis: waktu ditutup harus setelah dibuka", () => {
    expect(quizFormSchema.safeParse(base).success).toBe(true);
    const bad = quizFormSchema.safeParse({ ...base, closesAt: "2027-01-04T07:00" });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0]?.path).toEqual(["closesAt"]);
    expect(quizFormSchema.safeParse({ ...base, durationMinutes: "2" }).success).toBe(false);
  });

  it("soal PG butuh ≥2 pilihan terisi dan kunci yang valid", () => {
    const mcq = {
      quizId: QUIZ_ID,
      kind: "mcq",
      prompt: "Apa itu SCORM?",
      points: "2",
      options: ["A", "B"],
      correctIndex: 1,
    };
    expect(questionSchema.safeParse(mcq).success).toBe(true);
    expect(questionSchema.safeParse({ ...mcq, options: ["A", ""] }).success).toBe(false);
    expect(questionSchema.safeParse({ ...mcq, correctIndex: 2 }).success).toBe(false);
    expect(questionSchema.safeParse({ ...mcq, correctIndex: null }).success).toBe(false);
  });

  it("soal B/S butuh kunci, esai tidak", () => {
    const tf = {
      quizId: QUIZ_ID,
      kind: "true_false",
      prompt: "Pernyataan uji",
      points: 1,
      options: [],
      correctIndex: null,
    };
    expect(questionSchema.safeParse(tf).success).toBe(false);
    expect(questionSchema.safeParse({ ...tf, correctIndex: 0 }).success).toBe(true);
    expect(questionSchema.safeParse({ ...tf, kind: "essay" }).success).toBe(true);
  });
});
