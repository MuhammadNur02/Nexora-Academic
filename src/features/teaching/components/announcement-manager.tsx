"use client";

import {
  RiAddLine,
  RiDeleteBinLine,
  RiMegaphoneLine,
  RiPencilLine,
  RiPushpin2Fill,
  RiPushpin2Line,
} from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { EmptyState } from "@/components/shared/empty-state";
import { Markdown } from "@/components/shared/markdown";
import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatDateTime } from "@/lib/format";

import {
  createAnnouncementAction,
  deleteAnnouncementAction,
  toggleAnnouncementPinAction,
  updateAnnouncementAction,
} from "../actions";

export type ClassAnnouncement = {
  id: string;
  title: string;
  body: string;
  is_pinned: boolean;
  published_at: string;
  updated_at: string;
};

/** FR-KLS-03 — pengumuman kelas: buat/ubah/pin/hapus. Peserta mendapat notifikasi via trigger DB. */
export function AnnouncementManager({ classId, items }: { classId: string; items: ClassAnnouncement[] }) {
  const [editing, setEditing] = useState<ClassAnnouncement | "new" | null>(null);
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button onClick={() => setEditing("new")}>
          <RiAddLine aria-hidden />
          Buat pengumuman
        </Button>
      </div>
      {items.length === 0 ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          <EmptyState
            icon={RiMegaphoneLine}
            title="Belum ada pengumuman kelas"
            description="Pengumuman baru langsung dikirim sebagai notifikasi ke seluruh peserta."
          />
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((a) => (
            <AnnouncementItem key={a.id} item={a} onEdit={() => setEditing(a)} />
          ))}
        </ul>
      )}
      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-2xl">
          {editing !== null && (
            <AnnouncementForm
              key={editing === "new" ? "new" : editing.id}
              classId={classId}
              item={editing === "new" ? null : editing}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AnnouncementItem({ item, onEdit }: { item: ClassAnnouncement; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <li className="rounded-3xl border border-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[16px] font-semibold">{item.title}</h2>
            {item.is_pinned && <Pill tone="brand" icon={RiPushpin2Fill} label="Disematkan" />}
          </div>
          <p className="text-[12px] text-muted-foreground">
            {formatDateTime(item.published_at)}
            {item.updated_at !== item.published_at && " · diperbarui"}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={item.is_pinned ? `Lepas sematan ${item.title}` : `Sematkan ${item.title}`}
            aria-pressed={item.is_pinned}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const r = await toggleAnnouncementPinAction({ id: item.id, pinned: !item.is_pinned });
                if (!r.ok) toast.error(r.error);
              })
            }
          >
            {item.is_pinned ? <RiPushpin2Fill aria-hidden /> : <RiPushpin2Line aria-hidden />}
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label={`Ubah ${item.title}`} onClick={onEdit}>
            <RiPencilLine aria-hidden />
          </Button>
          <ConfirmAction
            trigger={
              <Button variant="ghost" size="icon-sm" aria-label={`Hapus ${item.title}`}>
                <RiDeleteBinLine aria-hidden />
              </Button>
            }
            title="Hapus pengumuman?"
            description={`“${item.title}” akan dihapus dari kelas.`}
            confirmLabel="Hapus"
            successMessage="Pengumuman dihapus"
            onConfirm={async () => {
              const r = await deleteAnnouncementAction({ id: item.id });
              return r.ok ? { ok: true } : r;
            }}
          />
        </div>
      </div>
      <Markdown className="mt-3">{item.body}</Markdown>
    </li>
  );
}

function AnnouncementForm({
  classId,
  item,
  onDone,
}: {
  classId: string;
  item: ClassAnnouncement | null;
  onDone: () => void;
}) {
  const [title, setTitle] = useState(item?.title ?? "");
  const [body, setBody] = useState(item?.body ?? "");
  const [pinned, setPinned] = useState(item?.is_pinned ?? false);
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <DialogHeader>
        <DialogTitle>{item ? "Ubah pengumuman" : "Pengumuman baru"}</DialogTitle>
        <DialogDescription>
          {item
            ? "Perubahan langsung terlihat oleh peserta."
            : "Seluruh peserta kelas akan menerima notifikasi."}
        </DialogDescription>
      </DialogHeader>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setFormError(null);
          startTransition(async () => {
            const payload = { classId, title, body, pinned };
            const r = item
              ? await updateAnnouncementAction({ ...payload, id: item.id })
              : await createAnnouncementAction(payload);
            if (!r.ok) {
              setErrors(r.fieldErrors ?? {});
              if (!r.fieldErrors) setFormError(r.error);
              return;
            }
            toast.success(item ? "Pengumuman diperbarui" : "Pengumuman dikirim");
            onDone();
          });
        }}
      >
        <Field data-invalid={Boolean(errors.title) || undefined}>
          <FieldLabel htmlFor="ann-title">Judul</FieldLabel>
          <Input
            id="ann-title"
            value={title}
            maxLength={200}
            aria-invalid={Boolean(errors.title) || undefined}
            onChange={(e) => setTitle(e.target.value)}
          />
          <FieldError errors={errors.title?.map((message) => ({ message }))} />
        </Field>
        <Field data-invalid={Boolean(errors.body) || undefined}>
          <FieldLabel htmlFor="ann-body">Isi</FieldLabel>
          <MarkdownEditor
            id="ann-body"
            value={body}
            onChange={setBody}
            maxLength={10_000}
            invalid={Boolean(errors.body)}
          />
          <FieldError errors={errors.body?.map((message) => ({ message }))} />
        </Field>
        <div className="flex items-center gap-3 text-[14px]">
          <Switch id="ann-pin" checked={pinned} onCheckedChange={setPinned} />
          <label htmlFor="ann-pin">Sematkan di atas</label>
        </div>
        {formError && (
          <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
            {formError}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" loading={pending}>
            {item ? "Simpan" : "Kirim pengumuman"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
