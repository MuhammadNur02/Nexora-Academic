"use client";

import { RiErrorWarningLine, RiRefreshLine } from "@remixicon/react";

import { EmptyState } from "@/components/shared/empty-state";
import { useReportError } from "@/components/shared/use-report-error";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useReportError(error);

  return (
    <div className="rounded-3xl border border-border bg-card shadow-card">
      <EmptyState
        titleAs="h1"
        icon={RiErrorWarningLine}
        title="Halaman gagal dimuat"
        description={
          error.digest ? `Kode galat: ${error.digest}` : "Terjadi kesalahan tak terduga. Silakan coba lagi."
        }
        action={
          <Button onClick={() => retry()}>
            <RiRefreshLine aria-hidden />
            Coba lagi
          </Button>
        }
      />
    </div>
  );
}
