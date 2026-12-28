"use client";

import {
  RiDownload2Line,
  RiExternalLinkLine,
  RiEyeLine,
  RiEyeOffLine,
  RiFileList3Line,
  RiFilePdf2Line,
  RiFilePpt2Line,
  RiFileWord2Line,
  RiLink,
  RiPlayCircleLine,
  type RemixiconComponentType,
} from "@remixicon/react";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/format";
import type { Enums } from "@/types/database.types";

import { linkHost, videoEmbedUrl } from "../media";
import type { MeetingMaterial } from "../queries";

const typeIcon: Record<Enums<"material_type">, RemixiconComponentType> = {
  pdf: RiFilePdf2Line,
  ppt: RiFilePpt2Line,
  doc: RiFileWord2Line,
  video: RiPlayCircleLine,
  link: RiLink,
  other: RiFileList3Line,
};

function MaterialItem({ m }: { m: MeetingMaterial }) {
  const [open, setOpen] = useState(false);
  const Icon = typeIcon[m.type];
  const embed = m.type === "video" && m.externalUrl ? videoEmbedUrl(m.externalUrl) : null;
  const pdfInline = m.type === "pdf" && m.fileUrl;
  const missingFile = m.fileName !== null && !m.fileUrl && !m.externalUrl;

  return (
    <li className="space-y-4 rounded-3xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-start gap-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
          <Icon size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="leading-snug font-semibold">{m.title}</h3>
          {m.description && <p className="text-[14px] text-muted-foreground">{m.description}</p>}
          <p className="text-[12px] text-subtle-foreground">
            {m.fileName
              ? `${m.fileName}${m.fileSize ? ` · ${formatFileSize(m.fileSize)}` : ""}`
              : m.externalUrl
                ? linkHost(m.externalUrl)
                : null}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {pdfInline && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {open ? <RiEyeOffLine aria-hidden /> : <RiEyeLine aria-hidden />}
            {open ? "Tutup pratinjau" : "Lihat PDF"}
          </button>
        )}
        {m.downloadUrl && (
          <a href={m.downloadUrl} className={buttonVariants({ variant: "outline", size: "sm" })}>
            <RiDownload2Line aria-hidden />
            Unduh
          </a>
        )}
        {m.externalUrl && !embed && (
          <a
            href={m.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            <RiExternalLinkLine aria-hidden />
            Buka tautan
            <span className="sr-only">(tab baru)</span>
          </a>
        )}
        {missingFile && (
          <p className="text-[13px] text-destructive">Berkas belum tersedia. Hubungi dosen pengampu.</p>
        )}
      </div>

      {embed && (
        <div className="aspect-video overflow-hidden rounded-2xl bg-muted">
          <iframe
            src={embed}
            title={m.title}
            className="size-full"
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          />
        </div>
      )}
      {pdfInline && open && (
        <iframe
          src={m.fileUrl ?? undefined}
          title={`Pratinjau ${m.title}`}
          className="h-[70vh] w-full rounded-2xl border border-border bg-muted"
        />
      )}
    </li>
  );
}

export function MaterialList({ materials }: { materials: MeetingMaterial[] }) {
  if (materials.length === 0) {
    return (
      <EmptyState
        icon={RiFileList3Line}
        title="Belum ada materi"
        description="Dosen belum mengunggah materi untuk pertemuan ini."
      />
    );
  }
  return (
    <ul className="space-y-3">
      {materials.map((m) => (
        <MaterialItem key={m.id} m={m} />
      ))}
    </ul>
  );
}
