import { describe, expect, it } from "vitest";

import { markdownToPlain } from "./text";

describe("markdownToPlain", () => {
  it("membuang penanda tebal/miring/heading/list/tautan", () => {
    expect(markdownToPlain("Masa revisi hingga **15-01-2027**.")).toBe("Masa revisi hingga 15-01-2027.");
    expect(markdownToPlain("## Judul\n- satu\n- _dua_")).toBe("Judul satu dua");
    expect(markdownToPlain("Lihat [panduan](https://x.id) dan `kode`")).toBe("Lihat panduan dan kode");
  });
  it("tidak mengubah teks biasa", () => {
    expect(markdownToPlain("Kehadiran minimal 75% wajib")).toBe("Kehadiran minimal 75% wajib");
  });
});
