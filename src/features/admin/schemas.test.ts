import { describe, expect, it } from "vitest";

import {
  classSchema,
  mapUserCsv,
  periodSchema,
  syllabusFromText,
  syllabusToText,
  temporaryPassword,
  userSchema,
} from "./schemas";

const uuid = "11111111-1111-4111-8111-111111111111";

describe("admin schemas", () => {
  it("validates period ranges", () => {
    const base = {
      code: "20262",
      academicYear: "2026/2027",
      semester: "genap",
      name: "Semester Genap 2026/2027",
      startDate: "2027-02-01",
      endDate: "2027-07-01",
      krsOpenAt: "2027-01-20T08:00",
      krsCloseAt: "2027-01-31T23:59",
    };
    expect(periodSchema.safeParse(base).success).toBe(true);
    expect(periodSchema.safeParse({ ...base, endDate: "2027-01-01" }).success).toBe(false);
    expect(periodSchema.safeParse({ ...base, krsCloseAt: "2027-01-10T08:00" }).success).toBe(false);
  });

  it("validates class times", () => {
    const base = {
      courseId: uuid,
      periodId: uuid,
      lecturerId: uuid,
      className: "a",
      day: "senin",
      startTime: "08:00",
      endTime: "10:30",
      room: "Lab 1",
      capacity: 40,
    };
    const ok = classSchema.safeParse(base);
    expect(ok.success && ok.data.className).toBe("A");
    expect(classSchema.safeParse({ ...base, endTime: "07:00" }).success).toBe(false);
    expect(classSchema.safeParse({ ...base, day: "minggu" }).success).toBe(false);
  });

  it("round-trips syllabus text keeping meeting numbers", () => {
    const items = syllabusFromText("Pengantar\n\nHTML dasar");
    expect(items).toEqual([
      { meeting: 1, topic: "Pengantar" },
      { meeting: 3, topic: "HTML dasar" },
    ]);
    expect(syllabusToText(items)).toBe("Pengantar\n\nHTML dasar");
  });

  it("requires NIM & prodi for students only", () => {
    const s = {
      role: "mahasiswa",
      fullName: "Uji",
      email: "U@x.ac.id",
      studyProgramId: null,
      advisorId: null,
      entryYear: null,
      currentSemester: null,
    };
    expect(userSchema.safeParse(s).success).toBe(false);
    expect(userSchema.safeParse({ ...s, nim: "2654010001", studyProgramId: uuid }).success).toBe(true);
    expect(userSchema.safeParse({ ...s, role: "dosen", nidn: "123" }).success).toBe(false);
    expect(userSchema.safeParse({ ...s, role: "admin" }).success).toBe(true);
  });

  it("maps CSV users with lookups and reports bad lines", () => {
    const r = mapUserCsv(
      [
        ["role", "nama", "email", "nim", "prodi", "dosen_wali", "angkatan", "semester"],
        ["mahasiswa", "Ani", "ani@x.ac.id", "2654010001", "PIF", "dosen@x.ac.id", "2026", "1"],
        ["mahasiswa", "Budi", "budi@x.ac.id", "2654010002", "XXX", "", "", ""],
        ["dosen", "Dr. C", "ANI@x.ac.id", "", "", "", "", ""],
      ],
      { programs: new Map([["PIF", uuid]]), lecturers: new Map([["dosen@x.ac.id", uuid]]) },
    );
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]?.input).toMatchObject({ email: "ani@x.ac.id", advisorId: uuid, entryYear: 2026 });
    expect(r.errors.map((e) => e.line)).toEqual([3, 4]);
  });

  it("generates strong temporary passwords", () => {
    const p = temporaryPassword();
    expect(p).toHaveLength(14);
    expect(p).toMatch(/[A-Z]/);
    expect(p).toMatch(/[a-z]/);
    expect(p).toMatch(/[2-9]/);
  });
});
