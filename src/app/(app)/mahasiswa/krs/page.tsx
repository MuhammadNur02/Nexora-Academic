import { RiCalendarCloseLine, RiDownload2Line, RiFileList3Line, RiHistoryLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { KrsBuilder, StartKrsButton } from "@/features/krs";
import { getKrsPageData } from "@/features/krs/queries";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "KRS" };

export default async function KrsPage() {
  const profile = await requireRole("mahasiswa");
  const data = await getKrsPageData(profile);

  if (!data.period) {
    return (
      <div className="space-y-8">
        <PageHeader image="hero-siang" title="Kartu Rencana Studi" />
        <EmptyState icon={RiCalendarCloseLine} title="Belum ada periode akademik aktif" />
      </div>
    );
  }

  const { period, krs } = data;
  const editable = Boolean(krs && period.isOpen && (krs.status === "draft" || krs.status === "rejected"));
  const actions = (
    <>
      <Button asChild variant="ghost">
        <Link href="/mahasiswa/krs/riwayat">
          <RiHistoryLine aria-hidden />
          Riwayat
        </Link>
      </Button>
      {krs?.status === "approved" && (
        <Button asChild>
          <a href={`/api/krs/${krs.id}/pdf`} download>
            <RiDownload2Line aria-hidden />
            Unduh KRS (PDF)
          </a>
        </Button>
      )}
    </>
  );

  return (
    <div className="space-y-8">
      <PageHeader
        image="hero-siang"
        eyebrow={period.name}
        title="Kartu Rencana Studi"
        actions={actions}
        description={
          period.isOpen
            ? `Masa pengisian KRS dibuka hingga ${formatDateTime(period.krs_close_at)} WIB.`
            : `Masa pengisian KRS: ${formatDateTime(period.krs_open_at)} – ${formatDateTime(period.krs_close_at)} WIB (ditutup).`
        }
      />

      {!krs ? (
        <div className="rounded-3xl border border-border bg-card shadow-card">
          {period.isOpen ? (
            <EmptyState
              icon={RiFileList3Line}
              title="Anda belum mengisi KRS semester ini"
              description={`Batas maksimal ${data.maxCredits} SKS, dihitung dari IPS semester lalu.`}
              action={<StartKrsButton />}
            />
          ) : (
            <EmptyState
              icon={RiCalendarCloseLine}
              title="Masa pengisian KRS ditutup"
              description="Hubungi BAAK atau dosen wali bila Anda belum mengisi KRS."
            />
          )}
        </div>
      ) : (
        <KrsBuilder
          krs={{ id: krs.id, status: krs.status, reviewNote: krs.review_note, selectedIds: krs.selectedIds }}
          offered={data.offered}
          maxCredits={data.maxCredits}
          editable={editable}
          currentSemester={profile.current_semester}
        />
      )}
    </div>
  );
}
