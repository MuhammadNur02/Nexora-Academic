"use client";

import { RiCheckLine, RiCloseLine } from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

import { reviewKrsAction } from "../actions";

/** FR-PRW-03 — tombol setujui / tolak (catatan ≥ 10 karakter). */
export function KrsReviewActions({
  krsId,
  studentName,
  overLimit,
}: {
  krsId: string;
  studentName: string;
  overLimit: boolean;
}) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(approve: boolean) {
    setError(null);
    startTransition(async () => {
      const r = await reviewKrsAction({ krsId, approve, note: approve ? undefined : note });
      if (!r.ok) {
        const msg = r.fieldErrors?.note?.[0] ?? r.error;
        if (approve) toast.error(msg);
        else setError(msg);
        return;
      }
      toast.success(
        approve ? `KRS ${studentName} disetujui` : `KRS ${studentName} dikembalikan untuk revisi`,
      );
      setRejectOpen(false);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => setRejectOpen(true)} disabled={pending}>
        <RiCloseLine aria-hidden />
        Tolak
      </Button>
      <Button onClick={() => submit(true)} loading={pending && !rejectOpen} disabled={pending || overLimit}>
        <RiCheckLine aria-hidden />
        Setujui KRS
      </Button>
      <Dialog open={rejectOpen} onOpenChange={(o) => !pending && setRejectOpen(o)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tolak KRS {studentName}?</DialogTitle>
            <DialogDescription>
              Mahasiswa menerima notifikasi beserta catatan Anda, lalu dapat merevisi dan mengajukan ulang.
            </DialogDescription>
          </DialogHeader>
          <form
            noValidate
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim().length < 10) {
                setError("Catatan penolakan minimal 10 karakter");
                return;
              }
              submit(false);
            }}
          >
            <Field data-invalid={Boolean(error) || undefined}>
              <FieldLabel htmlFor="reject-note">Catatan revisi</FieldLabel>
              <Textarea
                id="reject-note"
                rows={4}
                maxLength={1000}
                value={note}
                aria-invalid={Boolean(error) || undefined}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. Ganti kelas PIF505 ke kelas B karena bentrok dengan jadwal PPL."
              />
              <FieldDescription>{note.trim().length}/10 karakter minimum</FieldDescription>
              <FieldError errors={error ? [{ message: error }] : []} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setRejectOpen(false)} disabled={pending}>
                Batal
              </Button>
              <Button type="submit" variant="destructive" loading={pending}>
                Tolak &amp; kirim catatan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
