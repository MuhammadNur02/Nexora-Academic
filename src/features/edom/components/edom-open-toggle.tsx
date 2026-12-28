"use client";

import { RiLock2Line, RiLockUnlockLine } from "@remixicon/react";
import { useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";

import { setEdomOpenAction } from "../actions";

/** Buka/tutup EDOM satu periode. Membuka mengirim notifikasi ke seluruh peserta kelas. */
export function EdomOpenToggle({
  periodId,
  periodName,
  open,
}: {
  periodId: string;
  periodName: string;
  open: boolean;
}) {
  const [pending, startTransition] = useTransition();
  if (open) {
    return (
      <Button
        variant="outline"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            const r = await setEdomOpenAction({ periodId, open: false });
            if (!r.ok) return void toast.error(r.error);
            toast.success(`EDOM ${periodName} ditutup`);
          })
        }
      >
        <RiLock2Line aria-hidden />
        Tutup EDOM
      </Button>
    );
  }
  return (
    <ConfirmAction
      trigger={
        <Button>
          <RiLockUnlockLine aria-hidden />
          Buka EDOM
        </Button>
      }
      title={`Buka EDOM ${periodName}?`}
      description="Seluruh mahasiswa peserta kelas di periode ini akan mendapat notifikasi untuk mengisi evaluasi dosen."
      confirmLabel="Buka & kirim notifikasi"
      destructive={false}
      successMessage={`EDOM ${periodName} dibuka`}
      onConfirm={async () => {
        const r = await setEdomOpenAction({ periodId, open: true });
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      }}
    />
  );
}
