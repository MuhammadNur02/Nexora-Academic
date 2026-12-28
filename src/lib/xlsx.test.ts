import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";

import { buildXlsx } from "./xlsx";

describe("buildXlsx", () => {
  it("produces a valid package with escaped inline strings and numbers", () => {
    const files = unzipSync(
      buildXlsx("Nilai A&B", ["NIM", "Nama", "Total"], [["2023001", "Rina <R>", 85.5]]),
    );
    expect(Object.keys(files).sort()).toEqual(
      [
        "[Content_Types].xml",
        "_rels/.rels",
        "xl/_rels/workbook.xml.rels",
        "xl/styles.xml",
        "xl/workbook.xml",
        "xl/worksheets/sheet1.xml",
      ].sort(),
    );
    const sheet = strFromU8(files["xl/worksheets/sheet1.xml"] ?? new Uint8Array());
    expect(sheet).toContain("Rina &lt;R&gt;");
    expect(sheet).toContain('<c r="C2"><v>85.5</v></c>');
    expect(strFromU8(files["xl/workbook.xml"] ?? new Uint8Array())).toContain('name="Nilai A&amp;B"');
  });
});
