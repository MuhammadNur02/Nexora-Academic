import { describe, expect, it } from "vitest";

import { describeUserAgent } from "./user-agent";

describe("describeUserAgent", () => {
  it("mengenali Chrome di Windows", () => {
    const ua =
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
    expect(describeUserAgent(ua)).toEqual({ browser: "Chrome", os: "Windows", mobile: false });
  });
  it("mengenali Edge dan Safari iPhone", () => {
    expect(
      describeUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36 Edg/131.0").browser,
    ).toBe("Edge");
    const iphone =
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";
    expect(describeUserAgent(iphone)).toEqual({ browser: "Safari", os: "iOS", mobile: true });
  });
  it("nilai kosong tetap aman", () => {
    expect(describeUserAgent(null)).toEqual({
      browser: "Peramban",
      os: "Perangkat tidak dikenal",
      mobile: false,
    });
  });
});
