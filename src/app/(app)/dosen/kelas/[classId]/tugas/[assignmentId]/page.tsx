import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { Markdown } from "@/components/shared/markdown";
import { Pill } from "@/components/shared/status-badge";
import { AssignmentActionsBar, AssignmentReview } from "@/features/teaching";
import { getAssignmentReview, getLecturerAssignment } from "@/features/teaching/assignment-queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Review Tugas" };

export default async function AssignmentReviewPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/tugas/[assignmentId]">) {
  const { classId, assignmentId } = await params;
  if (!z.uuid().safeParse(assignmentId).success) notFound();
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const a = await getLecturerAssignment(assignmentId, c.id);
  const rows = await getAssignmentReview(a.id, c.id);
  const submissions = rows.filter((r) => r.submission).length;

  return (
    <div className="space-y-6">
      <Link
        href={`/dosen/kelas/${c.id}/tugas`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Semua tugas
      </Link>
      <section className="space-y-4 rounded-3xl border border-border bg-card p-6 shadow-card">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold">{a.title}</h2>
              {!a.is_published && <Pill tone="neutral" label="Draf" />}
            </div>
            <p className="text-[13px] text-muted-foreground">
              Tenggat {formatDateTime(a.due_at)} · Skor maks. {Number(a.max_score)} ·{" "}
              {a.allowed_extensions.map((e) => e.toUpperCase()).join(", ")} ≤ {a.max_file_mb} MB
              {a.allow_late ? " · terlambat diterima" : " · terlambat ditolak"}
            </p>
          </div>
          <AssignmentActionsBar
            classId={c.id}
            assignmentId={a.id}
            title={a.title}
            published={a.is_published}
            submissions={submissions}
          />
        </div>
        <details className="group">
          <summary className="cursor-pointer text-[14px] font-medium text-brand">Lihat instruksi</summary>
          <Markdown className="mt-3">{a.instructions}</Markdown>
        </details>
      </section>
      <AssignmentReview rows={rows} maxScore={Number(a.max_score)} />
    </div>
  );
}
