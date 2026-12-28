"use client";

import { useEffect } from "react";

import { reportClientError } from "@/lib/delivery/report-client-error";

/** Laporkan error boundary ke log admin. Error server (punya digest) sudah dicatat di server. */
export function useReportError(error: Error & { digest?: string }) {
  useEffect(() => {
    console.error(error);
    if (error.digest) return;
    void reportClientError({
      message: error.message || error.name || "Error tanpa pesan",
      stack: error.stack?.slice(0, 8000),
      path: window.location.pathname.slice(0, 500),
    }).catch(() => {});
  }, [error]);
}
