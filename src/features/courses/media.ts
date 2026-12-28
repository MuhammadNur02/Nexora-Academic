/**
 * URL embed untuk materi video (FR-MAT-03). Hanya host yang dikenal yang di-embed;
 * selain itu ditampilkan sebagai tautan biasa (tidak pernah meng-iframe URL sembarang).
 */
export function videoEmbedUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\.|^m\./, "");
  const id = /^[A-Za-z0-9_-]{6,64}$/;

  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const v =
      url.pathname === "/watch"
        ? url.searchParams.get("v")
        : url.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    return v && id.test(v) ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "youtu.be") {
    const v = url.pathname.slice(1).split("/")[0];
    return v && id.test(v) ? `https://www.youtube-nocookie.com/embed/${v}` : null;
  }
  if (host === "drive.google.com") {
    const f = url.pathname.match(/^\/file\/d\/([^/]+)/)?.[1] ?? url.searchParams.get("id");
    return f && id.test(f) ? `https://drive.google.com/file/d/${f}/preview` : null;
  }
  return null;
}

/** Nama host untuk label tautan: "docs.flutter.dev" */
export function linkHost(raw: string): string {
  try {
    return new URL(raw).hostname.replace(/^www\./, "");
  } catch {
    return raw;
  }
}
