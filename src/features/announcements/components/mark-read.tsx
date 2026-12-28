"use client";

import { useEffect } from "react";

import { markAnnouncementsReadAction } from "../actions";

/**
 * Mencatat pengumuman yang ditampilkan sebagai sudah dibaca setelah halaman terbuka sebentar.
 * Pil "Baru" tetap terlihat pada kunjungan ini dan hilang pada kunjungan berikutnya.
 */
export function MarkAnnouncementsRead({ ids }: { ids: string[] }) {
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    const t = window.setTimeout(() => {
      void markAnnouncementsReadAction({ ids: key.split(",") });
    }, 1500);
    return () => window.clearTimeout(t);
  }, [key]);
  return null;
}
