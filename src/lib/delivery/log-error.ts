import "server-only";

import { createAnonRpcClient, deliveryConfig } from "./config";

type ErrorEntry = {
  kind: "server" | "client";
  message: string;
  digest?: string | null;
  path?: string | null;
  method?: string | null;
  stack?: string | null;
  userId?: string | null;
};

/** Catat error ke tabel app_errors (dibaca admin di /admin/log). Tidak pernah melempar. */
export async function logAppError(e: ErrorEntry) {
  const secret = deliveryConfig().secret;
  if (!secret) return;
  try {
    await createAnonRpcClient().rpc("log_app_error", {
      p_secret: secret,
      p_kind: e.kind,
      p_message: e.message.slice(0, 2000) || "(tanpa pesan)",
      p_digest: e.digest?.slice(0, 100) ?? undefined,
      p_path: e.path?.slice(0, 500) ?? undefined,
      p_method: e.method?.slice(0, 10) ?? undefined,
      p_stack: e.stack?.slice(0, 8000) ?? undefined,
      p_user_id: e.userId ?? undefined,
    });
  } catch {
    // Pencatatan error tidak boleh memicu error baru.
  }
}
