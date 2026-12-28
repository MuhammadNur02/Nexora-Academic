import type { Metadata } from "next";

import { PageHeader } from "@/components/shared/page-header";
import { EdomClassList } from "@/features/edom";
import { getStudentEdom } from "@/features/edom/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Evaluasi Dosen (EDOM)" };

export default async function StudentEdomPage() {
  const profile = await requireRole("mahasiswa");
  const { period, classes } = await getStudentEdom(profile);
  const pending = classes.filter((c) => !c.submittedAt).length;
  const open = period?.open ?? false;
  return (
    <div className="space-y-8">
      <PageHeader
        image="perpustakaan"
        eyebrow={period?.name}
        title="Evaluasi Dosen (EDOM)"
        description={
          !open
            ? "EDOM dibuka BAAK menjelang akhir semester. Anda akan mendapat notifikasi saat dibuka."
            : pending
              ? `${pending} dari ${classes.length} mata kuliah belum dievaluasi. Jawaban Anda anonim.`
              : "Semua mata kuliah sudah Anda evaluasi. Terima kasih!"
        }
      />
      <EdomClassList classes={classes} open={open} />
    </div>
  );
}
