"use client";

import { RiDeleteBin6Line } from "@remixicon/react";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";

import { clearAppErrorsAction } from "../actions";

export function ClearErrorsButton({ kind, total }: { kind: "server" | "client" | null; total: number }) {
  return (
    <ConfirmAction
      trigger={
        <Button variant="outline" disabled={total === 0}>
          <RiDeleteBin6Line aria-hidden />
          Kosongkan log
        </Button>
      }
      title="Kosongkan log error?"
      description={`${total} catatan error${kind ? ` (${kind === "server" ? "server" : "browser"})` : ""} akan dihapus permanen. Riwayat aktivitas tidak terpengaruh.`}
      confirmLabel="Hapus log"
      onConfirm={() => clearAppErrorsAction({ kind })}
      successMessage="Log error dikosongkan"
    />
  );
}
