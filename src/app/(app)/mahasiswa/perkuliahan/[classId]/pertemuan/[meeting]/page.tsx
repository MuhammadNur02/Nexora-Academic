import { RiArrowLeftLine, RiArrowLeftSLine, RiArrowRightSLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { buttonVariants } from "@/components/ui/button";
import { MaterialList, MeetingStrip } from "@/features/courses";
import { getMeeting, MEETINGS } from "@/features/courses/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Pertemuan" };

const paramsSchema = z.object({ classId: z.uuid(), meeting: z.coerce.number().int().min(1).max(MEETINGS) });

export default async function PertemuanPage({
  params,
}: PageProps<"/mahasiswa/perkuliahan/[classId]/pertemuan/[meeting]">) {
  const parsed = paramsSchema.safeParse(await params);
  if (!parsed.success) notFound();
  const { classId, meeting } = parsed.data;
  const profile = await requireRole("mahasiswa");
  const m = await getMeeting(profile, classId, meeting);
  if (!m) notFound();

  const base = `/mahasiswa/perkuliahan/${classId}/pertemuan`;
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href={`/mahasiswa/perkuliahan/${classId}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        {m.courseName}
      </Link>

      <header className="space-y-2">
        <p className="text-[12px] font-semibold tracking-wide text-muted-foreground">
          {m.courseCode} · Kelas {m.className} · Pertemuan {meeting} dari {MEETINGS}
        </p>
        <h1 className="text-3xl font-medium">{m.topic ?? `Pertemuan ${meeting}`}</h1>
      </header>

      <MeetingStrip classId={classId} withMaterials={m.withMaterials} current={meeting} />

      <MaterialList materials={m.materials} />

      <nav aria-label="Navigasi pertemuan" className="flex justify-between gap-3">
        {meeting > 1 ? (
          <Link href={`${base}/${meeting - 1}`} className={buttonVariants({ variant: "outline" })}>
            <RiArrowLeftSLine aria-hidden />
            Pertemuan {meeting - 1}
          </Link>
        ) : (
          <span />
        )}
        {meeting < MEETINGS && (
          <Link href={`${base}/${meeting + 1}`} className={buttonVariants({ variant: "outline" })}>
            Pertemuan {meeting + 1}
            <RiArrowRightSLine aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}
