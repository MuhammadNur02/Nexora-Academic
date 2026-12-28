"use client";

import { RiAddLine, RiMegaphoneLine, RiPushpin2Fill } from "@remixicon/react";
import { useState } from "react";
import { toast } from "sonner";

import { EmptyState } from "@/components/shared/empty-state";
import { Markdown } from "@/components/shared/markdown";
import { MarkdownEditor } from "@/components/shared/markdown-editor";
import { Pill } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { formatDateTime } from "@/lib/format";

import { deleteCampusAnnouncementAction, saveCampusAnnouncementAction } from "../actions";
import type { CampusAnnouncement } from "../queries";
import { FormDialog, RowActions, SelectField, TextField, useAdminForm } from "./form-kit";

const AUDIENCE = { all: "Semua civitas", mahasiswa: "Mahasiswa", dosen: "Dosen" } as const;

/** FR-ADM-04 — pengumuman kampus dengan audiens (RLS read_audience membatasi pembaca). */
export function CampusAnnouncements({ items }: { items: CampusAnnouncement[] }) {
  const [editing, setEditing] = useState<CampusAnnouncement | "new" | null>(null);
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
          <EmptyState icon={RiMegaphoneLine} title="Belum ada pengumuman kampus" />
        </div>
      ) : (
        <ul className="space-y-3">
          {items.map((a) => (
            <li key={a.id} className="rounded-3xl border border-border bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[16px] font-semibold">{a.title}</h2>
                    <Pill tone="info" label={AUDIENCE[a.audience as keyof typeof AUDIENCE] ?? a.audience} />
                    {a.is_pinned && <Pill tone="brand" icon={RiPushpin2Fill} label="Disematkan" />}
                  </div>
                  <p className="text-[12px] text-muted-foreground">{formatDateTime(a.published_at)}</p>
                </div>
                <RowActions
                  name={a.title}
                  onEdit={() => setEditing(a)}
                  onDelete={() => deleteCampusAnnouncementAction({ id: a.id })}
                />
              </div>
              <Markdown className="mt-3">{a.body}</Markdown>
            </li>
          ))}
        </ul>
      )}
      {editing !== null && (
        <AnnouncementForm
          key={editing === "new" ? "new" : editing.id}
          item={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function AnnouncementForm({ item, onClose }: { item: CampusAnnouncement | null; onClose: () => void }) {
  const f = useAdminForm();
  const [title, setTitle] = useState(item?.title ?? "");
  const [body, setBody] = useState(item?.body ?? "");
  const [audience, setAudience] = useState<"all" | "mahasiswa" | "dosen">(
    item?.audience === "mahasiswa" || item?.audience === "dosen" ? item.audience : "all",
  );
  const [pinned, setPinned] = useState(item?.is_pinned ?? false);
  return (
    <FormDialog
      open
      wide
      onOpenChange={(o) => !o && onClose()}
      title={item ? "Ubah pengumuman kampus" : "Pengumuman kampus baru"}
      pending={f.pending}
      formError={f.formError}
      onSubmit={() =>
        f.submit(
          () => saveCampusAnnouncementAction({ id: item?.id, title, body, audience, pinned }),
          () => {
            toast.success("Pengumuman disimpan");
            onClose();
          },
        )
      }
    >
      <TextField
        id="ca-title"
        label="Judul"
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        error={f.errors.title}
      />
      <SelectField
        id="ca-aud"
        label="Audiens"
        options={Object.entries(AUDIENCE).map(([value, label]) => ({ value, label }))}
        value={audience}
        onChange={(e) =>
          setAudience(e.target.value === "mahasiswa" || e.target.value === "dosen" ? e.target.value : "all")
        }
      />
      <Field data-invalid={Boolean(f.errors.body) || undefined}>
        <FieldLabel htmlFor="ca-body">Isi</FieldLabel>
        <MarkdownEditor
          id="ca-body"
          value={body}
          onChange={setBody}
          maxLength={10_000}
          invalid={Boolean(f.errors.body)}
        />
        <FieldError errors={f.errors.body?.map((message) => ({ message }))} />
      </Field>
      <div className="flex items-center gap-3 text-[14px]">
        <Switch id="ca-pin" checked={pinned} onCheckedChange={setPinned} />
        <label htmlFor="ca-pin">Sematkan di atas</label>
      </div>
    </FormDialog>
  );
}
