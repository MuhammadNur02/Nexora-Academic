"use client";

import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowUpLine,
  RiDeleteBinLine,
  RiExternalLinkLine,
  RiFileTextLine,
  RiLinksLine,
  RiPencilLine,
  RiVideoLine,
} from "@remixicon/react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/shared/confirm-action";
import { FileDropzone } from "@/components/shared/file-dropzone";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatFileSize } from "@/lib/format";
import type { SyllabusItem } from "@/lib/syllabus";
import { uploadWithProgress } from "@/lib/upload";

import {
  createFileMaterialAction,
  createLinkMaterialAction,
  deleteMaterialAction,
  moveMaterialAction,
  prepareMaterialUploadAction,
  updateMaterialAction,
} from "../actions";
import type { ClassMaterial } from "../queries";
import { linkMaterialSchema, materialContentType, validateMaterialFile } from "../rules";

const MEETINGS = 16;

type Props = { classId: string; materials: ClassMaterial[]; syllabus: SyllabusItem[] };

/** FR-KLS-01/02 — materi per pertemuan 1–16: unggah file / tautan, ubah, urutkan, hapus. */
export function MaterialManager({ classId, materials, syllabus }: Props) {
  const [addFor, setAddFor] = useState<number | null>(null);
  const [editing, setEditing] = useState<ClassMaterial | null>(null);
  const topic = new Map(syllabus.map((s) => [s.meeting, s.topic]));

  return (
    <div className="space-y-3">
      {Array.from({ length: MEETINGS }, (_, i) => i + 1).map((m) => {
        const items = materials.filter((x) => x.meeting_number === m);
        return (
          <section
            key={m}
            aria-labelledby={`pertemuan-${m}`}
            className="rounded-3xl border border-border bg-card p-5 shadow-card"
          >
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 id={`pertemuan-${m}`} className="text-[15px] font-semibold">
                  Pertemuan {m}
                </h2>
                {topic.get(m) && <p className="text-[13px] text-muted-foreground">{topic.get(m)}</p>}
              </div>
              <Button variant="secondary" size="sm" onClick={() => setAddFor(m)}>
                <RiAddLine aria-hidden />
                Tambah materi
                <span className="sr-only"> pertemuan {m}</span>
              </Button>
            </header>
            {items.length > 0 && (
              <ul className="mt-4 space-y-2">
                {items.map((x, idx) => (
                  <MaterialRow
                    key={x.id}
                    item={x}
                    first={idx === 0}
                    last={idx === items.length - 1}
                    onEdit={() => setEditing(x)}
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}

      <AddMaterialDialog classId={classId} meeting={addFor} onClose={() => setAddFor(null)} />
      <EditMaterialDialog item={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function MaterialRow({
  item,
  first,
  last,
  onEdit,
}: {
  item: ClassMaterial;
  first: boolean;
  last: boolean;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const Icon = item.type === "video" ? RiVideoLine : item.type === "link" ? RiLinksLine : RiFileTextLine;

  function move(direction: "up" | "down") {
    startTransition(async () => {
      const res = await moveMaterialAction({ id: item.id, direction });
      if (!res.ok) toast.error(res.error);
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface-muted p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
        <Icon size={18} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{item.title}</p>
        <p className="truncate text-[12px] text-muted-foreground">
          {item.file_name
            ? `${item.file_name}${item.file_size ? ` · ${formatFileSize(item.file_size)}` : ""}`
            : item.external_url}
        </p>
      </div>
      <div className="flex items-center gap-1">
        {item.external_url && (
          <Button asChild variant="ghost" size="icon-sm">
            <a
              href={item.external_url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Buka ${item.title}`}
            >
              <RiExternalLinkLine aria-hidden />
            </a>
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Naikkan ${item.title}`}
          disabled={first || pending}
          onClick={() => move("up")}
        >
          <RiArrowUpLine aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Turunkan ${item.title}`}
          disabled={last || pending}
          onClick={() => move("down")}
        >
          <RiArrowDownLine aria-hidden />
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
          title="Hapus materi?"
          description={
            item.storage_path
              ? `“${item.title}” dan file-nya akan dihapus permanen.`
              : `Tautan “${item.title}” akan dihapus.`
          }
          confirmLabel="Hapus"
          successMessage="Materi dihapus"
          onConfirm={async () => {
            const r = await deleteMaterialAction({ id: item.id });
            return r.ok ? { ok: true } : r;
          }}
        />
      </div>
    </li>
  );
}

function AddMaterialDialog({
  classId,
  meeting,
  onClose,
}: {
  classId: string;
  meeting: number | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"file" | "link">("file");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [kind, setKind] = useState<"video" | "link">("video");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const busy = pending || progress !== null;

  function reset() {
    setTitle("");
    setDescription("");
    setFile(null);
    setUrl("");
    setKind("video");
    setProgress(null);
    setError(null);
    setTab("file");
  }

  function close() {
    if (busy) return;
    reset();
    onClose();
  }

  async function submitFile(m: number) {
    if (!file) {
      setError("Pilih file materi");
      return;
    }
    const prep = await prepareMaterialUploadAction({
      classId,
      meeting: m,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
    });
    if (!prep.ok) {
      setError(prep.error);
      return;
    }
    try {
      setProgress(0);
      await uploadWithProgress(prep.data.signedUrl, file, materialContentType(file), setProgress);
    } catch {
      setProgress(null);
      setError("Unggahan gagal. Periksa koneksi lalu coba lagi.");
      return;
    }
    const res = await createFileMaterialAction({
      classId,
      meeting: m,
      path: prep.data.path,
      fileName: file.name,
      title: title || file.name.replace(/\.[^.]+$/, ""),
      description: description || undefined,
    });
    setProgress(null);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success("Materi diunggah");
    reset();
    onClose();
  }

  async function submitLink(m: number) {
    const parsed = linkMaterialSchema.safeParse({
      classId,
      meeting: m,
      title,
      description: description || undefined,
      url,
      kind,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Data tidak valid");
      return;
    }
    const res = await createLinkMaterialAction(parsed.data);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    toast.success("Tautan ditambahkan");
    reset();
    onClose();
  }

  return (
    <Dialog open={meeting !== null} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah materi · Pertemuan {meeting}</DialogTitle>
          <DialogDescription>Mahasiswa peserta kelas dapat melihat materi ini segera.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (meeting === null) return;
            setError(null);
            startTransition(() => (tab === "file" ? submitFile(meeting) : submitLink(meeting)));
          }}
          className="space-y-4"
        >
          <Tabs value={tab} onValueChange={(v) => setTab(v === "link" ? "link" : "file")}>
            <TabsList aria-label="Jenis materi">
              <TabsTrigger value="file">File</TabsTrigger>
              <TabsTrigger value="link">Tautan / video</TabsTrigger>
            </TabsList>
            <TabsContent value="file" className="pt-2">
              <FileDropzone
                extensions={["pdf", "ppt", "pptx", "doc", "docx"]}
                validate={validateMaterialFile}
                onFile={(f) => {
                  setFile(f);
                  setError(null);
                }}
                hint="PDF, PPT/PPTX, DOC/DOCX · maks. 50 MB"
                disabled={busy}
                label={file ? `Ganti file (${file.name})` : "Pilih file materi"}
              />
              {progress !== null && (
                <Progress value={progress} aria-label={`Mengunggah ${progress}%`} className="mt-3 h-2" />
              )}
            </TabsContent>
            <TabsContent value="link" className="space-y-3 pt-2">
              <Field>
                <FieldLabel htmlFor="mat-url">URL</FieldLabel>
                <Input
                  id="mat-url"
                  type="url"
                  inputMode="url"
                  placeholder="https://www.youtube.com/watch?v=…"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
              </Field>
              <div role="radiogroup" aria-label="Jenis tautan" className="flex gap-2">
                {(["video", "link"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={kind === k}
                    onClick={() => setKind(k)}
                    className={
                      kind === k
                        ? "rounded-full bg-brand-soft px-4 py-1.5 text-[13px] font-medium text-brand"
                        : "rounded-full bg-surface-muted px-4 py-1.5 text-[13px] font-medium text-muted-foreground"
                    }
                  >
                    {k === "video" ? "Video (YouTube/Drive)" : "Tautan lain"}
                  </button>
                ))}
              </div>
            </TabsContent>
          </Tabs>

          <Field>
            <FieldLabel htmlFor="mat-title">Judul</FieldLabel>
            <Input
              id="mat-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                tab === "file" ? "Kosongkan untuk memakai nama file" : "Mis. Video penjelasan JOIN"
              }
              maxLength={200}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="mat-desc">Deskripsi (opsional)</FieldLabel>
            <Textarea
              id="mat-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
            />
          </Field>
          {error && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-[13px] text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={close} disabled={busy}>
              Batal
            </Button>
            <Button type="submit" loading={busy}>
              {tab === "file" ? "Unggah" : "Simpan tautan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditMaterialDialog({ item, onClose }: { item: ClassMaterial | null; onClose: () => void }) {
  return (
    <Dialog open={item !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {item && <EditMaterialForm key={item.id} item={item} onDone={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function EditMaterialForm({ item, onDone }: { item: ClassMaterial; onDone: () => void }) {
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <>
      <DialogHeader>
        <DialogTitle>Ubah materi</DialogTitle>
        <DialogDescription>Pertemuan {item.meeting_number}</DialogDescription>
      </DialogHeader>
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const res = await updateMaterialAction({
              id: item.id,
              title,
              description: description || undefined,
            });
            if (!res.ok) {
              setError(res.fieldErrors?.title?.[0] ?? res.error);
              return;
            }
            toast.success("Materi diperbarui");
            onDone();
          });
        }}
      >
        <Field data-invalid={Boolean(error) || undefined}>
          <FieldLabel htmlFor="edit-title">Judul</FieldLabel>
          <Input id="edit-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
          <FieldError errors={error ? [{ message: error }] : []} />
        </Field>
        <Field>
          <FieldLabel htmlFor="edit-desc">Deskripsi</FieldLabel>
          <Textarea
            id="edit-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
          />
        </Field>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" loading={pending}>
            Simpan
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
