import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.types";

import { matchesSignature, SIGNATURE_BYTES } from "./file-signature";

const PUBLIC_BUCKETS = new Set(["avatars"]);

/**
 * Baca ±1 KB awal objek Storage (Range request lewat signed URL berumur pendek, memakai sesi
 * pengguna — RLS storage tetap berlaku) lalu cocokkan magic bytes dengan ekstensi.
 */
export async function storedFileMatches(
  supabase: SupabaseClient<Database>,
  bucket: string,
  path: string,
  ext: string,
): Promise<boolean> {
  const store = supabase.storage.from(bucket);
  const { data, error } = await store.createSignedUrl(path, 30);
  // Bucket publik (avatars) tidak punya policy SELECT → signed URL ditolak; pakai URL publiknya.
  const url =
    error || !data
      ? PUBLIC_BUCKETS.has(bucket)
        ? store.getPublicUrl(path).data.publicUrl
        : null
      : data.signedUrl;
  if (!url) return false;
  try {
    const res = await fetch(url, {
      headers: { Range: `bytes=0-${SIGNATURE_BYTES - 1}` },
      cache: "no-store",
    });
    if (!res.ok) return false;
    const head = new Uint8Array(await res.arrayBuffer()).subarray(0, SIGNATURE_BYTES);
    return matchesSignature(ext, head);
  } catch {
    return false;
  }
}
