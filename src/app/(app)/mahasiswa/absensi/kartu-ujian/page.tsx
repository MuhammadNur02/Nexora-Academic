import { RiArrowLeftLine, RiIdCardLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { EmptyState } from "@/components/shared/empty-state";
import { SegmentedLinks } from "@/components/shared/segmented-links";
import { EXAM, EXAM_TYPES, ExamCardView, type ExamType } from "@/features/exam-card";
import { getExamCard } from "@/features/exam-card/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Kartu Ujian" };

export default async function ExamCardPage({ searchParams }: PageProps<"/mahasiswa/absensi/kartu-ujian">) {
  const profile = await requireRole("mahasiswa");
  const { jenis } = await searchParams;
  const asked = z.enum(EXAM_TYPES).safeParse(Array.isArray(jenis) ? jenis[0] : jenis);
  const data = await getExamCard(profile, asked.success ? asked.data : null);
  const exam: ExamType = data?.exam ?? (asked.success ? asked.data : "uas");

  return (
    <div className="space-y-6">
      <Link
        href="/mahasiswa/absensi"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Absensi
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-[28px] leading-tight font-semibold md:text-[32px]">Kartu Ujian</h1>
          <p className="text-[14px] text-muted-foreground">
            Kartu peserta {EXAM[exam].label.toLowerCase()} beserta syarat kehadiran tiap mata kuliah.
          </p>
        </div>
        <SegmentedLinks
          label="Jenis ujian"
          items={EXAM_TYPES.map((t) => ({
            label: EXAM[t].short,
            href: `/mahasiswa/absensi/kartu-ujian?jenis=${t}`,
            active: t === exam,
          }))}
        />
      </header>
      {data ? (
        <ExamCardView data={data} />
      ) : (
        <EmptyState
          icon={RiIdCardLine}
          title="Belum ada periode aktif"
          description="Kartu ujian tersedia saat semester berjalan."
        />
      )}
    </div>
  );
}
