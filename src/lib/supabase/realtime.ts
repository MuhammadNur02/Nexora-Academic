import type { RealtimeChannel } from "@supabase/supabase-js";

import { createClient } from "./client";

type BrowserSupabase = ReturnType<typeof createClient>;

/**
 * Subscribe channel Realtime SETELAH token sesi dipasang ke socket.
 *
 * Client browser @supabase/ssr memuat sesi dari cookie secara async; bila channel di-join lebih dulu,
 * join terkirim tanpa `access_token` → diproses sebagai anon → postgres_changes pada tabel ber-RLS
 * ditolak ("invalid column for filter"). Pembaruan token berikutnya ditangani supabase-js otomatis.
 *
 * @returns fungsi cleanup untuk useEffect
 */
export function subscribeWithAuth(
  build: (supabase: BrowserSupabase) => RealtimeChannel,
  onStatus?: (status: string) => void,
): () => void {
  const supabase = createClient();
  let channel: RealtimeChannel | null = null;
  let cancelled = false;

  void (async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    await supabase.realtime.setAuth(session?.access_token ?? null);
    if (cancelled) return;
    channel = build(supabase).subscribe((status) => onStatus?.(status));
  })();

  return () => {
    cancelled = true;
    if (channel) void supabase.removeChannel(channel);
  };
}
