import type { NextConfig } from "next";

/**
 * Header keamanan (Agent.md §8, T6.2.3).
 *
 * CSP tanpa nonce: Partial Prerendering/Cache Components tidak kompatibel dengan nonce
 * (lihat docs/app/guides/content-security-policy.md), jadi skrip inline Next diizinkan
 * lewat 'unsafe-inline' — sedangkan ORIGIN dibatasi ketat: hanya situs sendiri + Supabase
 * (API, Realtime, Storage) + pemutar embed YouTube-nocookie / Google Drive.
 */
const isDev = process.env.NODE_ENV === "development";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;
const supabaseOrigins = supabase
  ? [supabase.origin, `${supabase.protocol === "https:" ? "wss:" : "ws:"}//${supabase.host}`]
  : [];

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${supabase?.origin ?? ""}`,
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigins.join(" ")}`,
  `frame-src 'self' blob: ${supabase?.origin ?? ""} https://www.youtube-nocookie.com https://drive.google.com`,
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Hanya bila backend sudah HTTPS (produksi) — di lokal Supabase berjalan di http.
  ...(supabase?.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
]
  .map((d) => d.trim())
  .join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera hanya untuk scan QR absensi di origin sendiri.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Semua halaman portal membaca sesi login (Supabase) → tidak bisa "instan" menurut validasi default,
    // sehingga dev overlay dibanjiri peringatan "uncached data" pada setiap rute. Validasi hanya untuk segmen
    // yang eksplisit memakai `export const instant` (docs: authentication-with-cache-components → Migrating).
    instantInsights: { validationLevel: "manual-warning" },
  },
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
};

export default nextConfig;
