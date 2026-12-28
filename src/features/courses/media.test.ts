import { describe, expect, it } from "vitest";

import { linkHost, videoEmbedUrl } from "./media";

describe("videoEmbedUrl", () => {
  it("YouTube watch, youtu.be, shorts → nocookie embed", () => {
    expect(videoEmbedUrl("https://www.youtube.com/watch?v=abcDEF12345&t=30")).toBe(
      "https://www.youtube-nocookie.com/embed/abcDEF12345",
    );
    expect(videoEmbedUrl("https://youtu.be/abcDEF12345")).toBe(
      "https://www.youtube-nocookie.com/embed/abcDEF12345",
    );
    expect(videoEmbedUrl("https://m.youtube.com/shorts/abcDEF12345")).toBe(
      "https://www.youtube-nocookie.com/embed/abcDEF12345",
    );
  });
  it("Google Drive → /preview", () => {
    expect(videoEmbedUrl("https://drive.google.com/file/d/1AbC_dEf-123456/view?usp=sharing")).toBe(
      "https://drive.google.com/file/d/1AbC_dEf-123456/preview",
    );
  });
  it("menolak host lain, http, dan ID aneh", () => {
    expect(videoEmbedUrl("https://evil.example/watch?v=abcDEF12345")).toBeNull();
    expect(videoEmbedUrl("http://youtube.com/watch?v=abcDEF12345")).toBeNull();
    expect(videoEmbedUrl("https://youtube.com/watch?v=<script>")).toBeNull();
    expect(videoEmbedUrl("bukan url")).toBeNull();
  });
  it("linkHost", () => {
    expect(linkHost("https://www.nngroup.com/articles/x")).toBe("nngroup.com");
  });
});
