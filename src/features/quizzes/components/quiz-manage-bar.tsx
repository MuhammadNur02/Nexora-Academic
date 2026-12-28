"use client";

import { RiBarChartBoxLine, RiDeleteBinLine, RiEyeOffLine, RiRocketLine } from "@remixicon/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";

import { deleteQuizAction, setQuizPublishedAction } from "../actions";

type Props = {
  classId: string;
  quizId: string;
  isPublished: boolean;
  questionCount: number;
  attemptCount: number;
};

/** Terbitkan / tarik / hapus kuis + tautan ke hasil. */
export function QuizManageBar({ classId, quizId, isPublished, questionCount, attemptCount }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const base = `/dosen/kelas/${classId}/kuis`;

  const setPublished = (published: boolean) =>
    startTransition(async () => {
      const r = await setQuizPublishedAction({ id: quizId, published });
      if (!r.ok) toast.error(r.error);
      else
        toast.success(
          published ? "Kuis diterbitkan — mahasiswa mendapat notifikasi" : "Kuis ditarik menjadi draf",
        );
    });

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-border bg-card p-4 shadow-card">
      <div className="flex flex-1 flex-wrap items-center gap-2 text-[14px]">
        {isPublished ? <Pill tone="success" label="Terbit" /> : <Pill tone="neutral" label="Draf" />}
        <span className="text-muted-foreground">
          {questionCount} soal · {attemptCount} pengerjaan
        </span>
      </div>
      <Button asChild variant="outline">
        <Link href={`${base}/${quizId}/hasil`}>
          <RiBarChartBoxLine aria-hidden />
          Hasil & penilaian
        </Link>
      </Button>
      {isPublished ? (
        attemptCount === 0 && (
          <Button variant="outline" loading={pending} onClick={() => setPublished(false)}>
            <RiEyeOffLine aria-hidden />
            Tarik ke draf
          </Button>
        )
      ) : (
        <Button loading={pending} disabled={questionCount === 0} onClick={() => setPublished(true)}>
          <RiRocketLine aria-hidden />
          Terbitkan
        </Button>
      )}
      {attemptCount === 0 && (
        <ConfirmAction
          trigger={
            <Button variant="ghost" aria-label="Hapus kuis">
              <RiDeleteBinLine aria-hidden />
            </Button>
          }
          title="Hapus kuis ini?"
          description="Semua soal dan kunci jawaban ikut terhapus. Tindakan ini tidak dapat dibatalkan."
          confirmLabel="Hapus"
          onConfirm={async () => {
            const r = await deleteQuizAction({ id: quizId });
            if (r.ok) router.push(base);
            return r.ok ? { ok: true } : r;
          }}
          successMessage="Kuis dihapus"
        />
      )}
    </div>
  );
}
