import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/shared/page-header";
import { KrsHistory } from "@/features/krs";
import { getKrsHistory } from "@/features/krs/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Riwayat KRS" };

export default async function KrsRiwayatPage() {
  const profile = await requireRole("mahasiswa");
  const items = await getKrsHistory(profile);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        href="/mahasiswa/krs"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        KRS semester ini
      </Link>
      <PageHeader
        image="hero-siang"
        title="Riwayat KRS"
        description="KRS seluruh semester beserta status persetujuan dosen wali."
      />
      <KrsHistory items={items} />
    </div>
  );
}
