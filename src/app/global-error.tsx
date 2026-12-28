"use client";

import { useReportError } from "@/components/shared/use-report-error";

/**
 * Galat di root layout: menggantikan seluruh dokumen, tanpa CSS global/tema (lihat docs
 * file-conventions/error.md) — karena itu gaya inline minimal & mengikuti skema warna OS.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useReportError(error);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "grid",
          placeItems: "center",
          fontFamily: "system-ui, sans-serif",
          colorScheme: "light dark",
        }}
      >
        <title>Terjadi kesalahan · Nexora Academic</title>
        <main style={{ textAlign: "center", padding: 24, maxWidth: 420 }}>
          <h1 style={{ fontSize: 22, marginBottom: 8 }}>Nexora Academic sedang bermasalah</h1>
          <p style={{ opacity: 0.7, marginBottom: 20 }}>
            {error.digest
              ? `Kode galat: ${error.digest}`
              : "Terjadi kesalahan tak terduga. Silakan coba lagi."}
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              background: "#15803d",
              color: "#fff",
              border: 0,
              borderRadius: 999,
              padding: "10px 20px",
              fontSize: 15,
              cursor: "pointer",
            }}
          >
            Coba lagi
          </button>
        </main>
      </body>
    </html>
  );
}
