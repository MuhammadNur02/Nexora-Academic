"use client";

import { RiErrorWarningLine, RiRefreshLine } from "@remixicon/react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { useReportError } from "@/components/shared/use-report-error";
import { Button } from "@/components/ui/button";

/** Batas galat untuk halaman publik & auth (landing, login, reset password). */
export default function RootError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useReportError(error);

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg items-center px-5">
      <div className="w-full rounded-3xl border border-border bg-card shadow-card">
        <EmptyState
          titleAs="h1"
          icon={RiErrorWarningLine}
          title="Halaman gagal dimuat"
          description={
            error.digest ? `Kode galat: ${error.digest}` : "Terjadi kesalahan tak terduga. Silakan coba lagi."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => retry()}>
                <RiRefreshLine aria-hidden />
                Coba lagi
              </Button>
              <Button asChild variant="secondary">
                <Link href="/login">Ke halaman masuk</Link>
              </Button>
            </div>
          }
        />
      </div>
    </main>
  );
}
