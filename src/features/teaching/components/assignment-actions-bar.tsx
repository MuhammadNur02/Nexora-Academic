"use client";

import { RiDeleteBinLine, RiEyeLine, RiEyeOffLine, RiFileZipLine, RiPencilLine } from "@remixicon/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";

import { deleteAssignmentAction, setAssignmentPublishedAction } from "../assignment-actions";

type Props = {
  classId: string;
  assignmentId: string;
  title: string;
  published: boolean;
  submissions: number;
};

/** Aksi header tugas: ubah, publikasi/draf, unduh ZIP, hapus (hanya bila belum ada pengumpulan). */
export function AssignmentActionsBar({ classId, assignmentId, title, published, submissions }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="secondary" size="sm">
        <Link href={`/dosen/kelas/${classId}/tugas/${assignmentId}/ubah`}>
          <RiPencilLine aria-hidden />
          Ubah
        </Link>
      </Button>
      {(!published || submissions === 0) && (
        <Button
          variant="secondary"
          size="sm"
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await setAssignmentPublishedAction({ id: assignmentId, published: !published });
              if (!r.ok) toast.error(r.error);
              else toast.success(published ? "Tugas disembunyikan (draf)" : "Tugas dipublikasikan");
            })
          }
        >
          {published ? <RiEyeOffLine aria-hidden /> : <RiEyeLine aria-hidden />}
          {published ? "Jadikan draf" : "Publikasikan"}
        </Button>
      )}
      {submissions > 0 && (
        <Button asChild variant="secondary" size="sm">
          <a href={`/api/tugas/${assignmentId}/zip`} download>
            <RiFileZipLine aria-hidden />
            Unduh semua (ZIP)
          </a>
        </Button>
      )}
      {submissions === 0 && (
        <ConfirmAction
          trigger={
            <Button variant="ghost" size="sm" className="text-destructive">
              <RiDeleteBinLine aria-hidden />
              Hapus
            </Button>
          }
          title="Hapus tugas?"
          description={`“${title}” akan dihapus permanen.`}
          confirmLabel="Hapus tugas"
          successMessage="Tugas dihapus"
          onConfirm={async () => {
            const r = await deleteAssignmentAction({ id: assignmentId });
            if (r.ok) router.push(`/dosen/kelas/${classId}/tugas`);
            return r.ok ? { ok: true } : r;
          }}
        />
      )}
    </div>
  );
}
