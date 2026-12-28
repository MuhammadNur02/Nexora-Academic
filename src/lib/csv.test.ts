import { describe, expect, it } from "vitest";

import { csvCell, parseDelimited, toCsv } from "./csv";

describe("csv", () => {
  it("escapes quotes, commas and newlines", () => {
    expect(csvCell('a "b", c')).toBe('"a ""b"", c"');
    expect(csvCell("x\ny")).toBe('"x\ny"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(85.5)).toBe("85.5");
  });

  it("neutralises formula injection in strings only", () => {
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell(-5)).toBe("-5");
  });

  it("round-trips through parseDelimited", () => {
    const csv = toCsv(["NIM", "Nama"], [["2023001", 'Rina "R", S.Pd']]);
    expect(parseDelimited(csv)).toEqual([
      ["NIM", "Nama"],
      ["2023001", 'Rina "R", S.Pd'],
    ]);
  });

  it("detects TSV and semicolon delimiters", () => {
    expect(parseDelimited("a\tb\n1\t2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
    expect(parseDelimited("a;b\r\n1;2")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("drops blank lines and BOM", () => {
    expect(parseDelimited("\uFEFFa,b\n\n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});
