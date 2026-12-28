import { describe, expect, it } from "vitest";

import { filterThreads, forumBase, parseForumFilter, replySchema, sortThreads, threadSchema } from "./rules";

const id = "a25b5729-d9d9-46e1-8601-78f8e12004d8";

describe("forum rules", () => {
  it("mengurutkan sematan dulu lalu aktivitas terbaru", () => {
    const out = sortThreads([
      { id: "a", isPinned: false, lastActivityAt: "2026-12-20T00:00:00Z" },
      { id: "b", isPinned: true, lastActivityAt: "2026-12-01T00:00:00Z" },
      { id: "c", isPinned: false, lastActivityAt: "2026-12-25T00:00:00Z" },
    ]);
    expect(out.map((t) => t.id)).toEqual(["b", "c", "a"]);
  });

  it("menyaring status jawaban", () => {
    const list = [{ hasAnswer: true }, { hasAnswer: false }, { hasAnswer: false }];
    expect(filterThreads(list, "terjawab")).toHaveLength(1);
    expect(filterThreads(list, "belum-terjawab")).toHaveLength(2);
    expect(filterThreads(list, "semua")).toHaveLength(3);
  });

  it("filter tak dikenal kembali ke semua", () => {
    expect(parseForumFilter("x")).toBe("semua");
    expect(parseForumFilter("terjawab")).toBe("terjawab");
  });

  it("memvalidasi topik dan balasan", () => {
    expect(threadSchema.safeParse({ classId: id, title: "ab", body: "x" }).success).toBe(false);
    expect(threadSchema.safeParse({ classId: id, title: "Pertanyaan", body: "Isi" }).success).toBe(true);
    expect(
      threadSchema.safeParse({ classId: id, title: "Pertanyaan", body: "Isi", meetingNumber: 17 }).success,
    ).toBe(false);
    expect(replySchema.safeParse({ threadId: id, body: "   " }).success).toBe(false);
  });

  it("path forum per peran", () => {
    expect(forumBase("dosen", id)).toBe(`/dosen/kelas/${id}/forum`);
    expect(forumBase("mahasiswa", id)).toBe(`/mahasiswa/perkuliahan/${id}/forum`);
  });
});
