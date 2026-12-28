/** Ringkas user-agent → "Chrome · Windows" (cukup untuk daftar sesi; tanpa library). */
export function describeUserAgent(ua: string | null | undefined): {
  browser: string;
  os: string;
  mobile: boolean;
} {
  const s = ua ?? "";
  const browser = /Edg\//.test(s)
    ? "Edge"
    : /OPR\/|Opera/.test(s)
      ? "Opera"
      : /Firefox\//.test(s)
        ? "Firefox"
        : /Chrome\/|CriOS\//.test(s)
          ? "Chrome"
          : /Safari\//.test(s)
            ? "Safari"
            : /node|undici|axios|curl|supabase/i.test(s)
              ? "Aplikasi/skrip"
              : "Peramban";
  const os = /Windows/.test(s)
    ? "Windows"
    : /Android/.test(s)
      ? "Android"
      : /iPhone|iPad|iOS/.test(s)
        ? "iOS"
        : /Mac OS X|Macintosh/.test(s)
          ? "macOS"
          : /Linux/.test(s)
            ? "Linux"
            : "Perangkat tidak dikenal";
  return { browser, os, mobile: /Mobile|Android|iPhone/.test(s) };
}
