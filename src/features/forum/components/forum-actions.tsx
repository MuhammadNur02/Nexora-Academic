"use client";

import { RiCheckboxCircleLine, RiDeleteBinLine, RiPushpinLine, RiUnpinLine } from "@remixicon/react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { Button } from "@/components/ui/button";

import { deletePostAction, deleteThreadAction, markAnswerAction, setThreadPinnedAction } from "../actions";

export function ThreadActions({
  threadId,
  basePath,
  isPinned,
  canPin,
  canDelete,
}: {
  threadId: string;
  basePath: string;
  isPinned: boolean;
  canPin: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <div className="flex shrink-0 gap-1">
      {canPin && (
        <Button
          variant="outline"
          size="sm"
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await setThreadPinnedAction({ id: threadId, pinned: !isPinned });
              if (!r.ok) toast.error(r.error);
              else toast.success(isPinned ? "Sematan dilepas" : "Diskusi disematkan");
            })
          }
        >
          {isPinned ? <RiUnpinLine aria-hidden /> : <RiPushpinLine aria-hidden />}
          {isPinned ? "Lepas sematan" : "Sematkan"}
        </Button>
      )}
      {canDelete && (
        <ConfirmAction
          trigger={
            <Button variant="ghost" size="sm" aria-label="Hapus diskusi">
              <RiDeleteBinLine aria-hidden />
            </Button>
          }
          title="Hapus diskusi ini?"
          description="Semua balasan ikut terhapus."
          confirmLabel="Hapus"
          successMessage="Diskusi dihapus"
          onConfirm={async () => {
            const r = await deleteThreadAction({ id: threadId });
            if (r.ok) router.push(basePath);
            return r.ok ? { ok: true } : r;
          }}
        />
      )}
    </div>
  );
}

export function PostActions({
  postId,
  isAnswer,
  canMark,
  canDelete,
}: {
  postId: string;
  isAnswer: boolean;
  canMark: boolean;
  canDelete: boolean;
}) {
  const [pending, startTransition] = useTransition();
  if (!canMark && !canDelete) return null;
  return (
    <div className="flex gap-1">
      {canMark && (
        <Button
          variant="ghost"
          size="sm"
          loading={pending}
          onClick={() =>
            startTransition(async () => {
              const r = await markAnswerAction({ id: postId, isAnswer: !isAnswer });
              if (!r.ok) toast.error(r.error);
            })
          }
        >
          <RiCheckboxCircleLine aria-hidden />
          {isAnswer ? "Batalkan jawaban" : "Tandai jawaban"}
        </Button>
      )}
      {canDelete && (
        <ConfirmAction
          trigger={
            <Button variant="ghost" size="sm" aria-label="Hapus balasan">
              <RiDeleteBinLine aria-hidden />
            </Button>
          }
          title="Hapus balasan ini?"
          description="Balasan akan dihapus permanen."
          confirmLabel="Hapus"
          successMessage="Balasan dihapus"
          onConfirm={() => deletePostAction({ id: postId })}
        />
      )}
    </div>
  );
}
