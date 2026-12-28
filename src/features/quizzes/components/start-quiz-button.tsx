"use client";

import { RiPlayLine } from "@remixicon/react";
import { useRouter } from "next/navigation";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";

import { startQuizAttemptAction } from "../actions";

/** Konfirmasi sebelum timer mulai berjalan. */
export function StartQuizButton({ quizId, durationMinutes }: { quizId: string; durationMinutes: number }) {
  const router = useRouter();
  return (
    <ConfirmAction
      trigger={
        <Button size="lg" className="w-full">
          <RiPlayLine aria-hidden />
          Mulai mengerjakan
        </Button>
      }
      title="Mulai sekarang?"
      description={`Timer ${durationMinutes} menit langsung berjalan dan tidak bisa dijeda, meskipun halaman ditutup. Pastikan koneksi stabil.`}
      confirmLabel="Mulai"
      destructive={false}
      onConfirm={async () => {
        const r = await startQuizAttemptAction({ quizId });
        if (r.ok) router.refresh();
        return r.ok ? { ok: true } : r;
      }}
    />
  );
}
