type PgLikeError = { code?: unknown; message?: unknown };

function isPgLike(e: unknown): e is PgLikeError {
  return typeof e === "object" && e !== null && ("code" in e || "message" in e);
}

/** Memetakan error Postgres/PostgREST ke pesan ramah (Agent.md §11). */
export function mapPostgrestError(e: unknown): string {
  if (!isPgLike(e)) return "Terjadi kesalahan. Silakan coba lagi.";
  const code = typeof e.code === "string" ? e.code : "";
  const message = typeof e.message === "string" ? e.message : "";

  switch (code) {
    case "42501":
      return message && !message.startsWith("new row violates") && !message.includes("permission denied")
        ? message
        : "Akses ditolak";
    case "23505":
      return "Data sudah ada";
    case "23503":
      return "Data masih digunakan atau referensinya tidak ditemukan";
    case "23514":
      return "Data tidak memenuhi aturan validasi";
    case "22003":
    case "22023":
      return message || "Nilai di luar rentang yang diizinkan";
    case "P0001":
    case "P0002":
      return message || "Permintaan tidak dapat diproses";
    case "PGRST116":
      return "Data tidak ditemukan";
    default:
      return "Terjadi kesalahan. Silakan coba lagi.";
  }
}

/** Error domain yang pesannya aman ditampilkan ke pengguna. */
export class UserFacingError extends Error {
  override name = "UserFacingError";
}
