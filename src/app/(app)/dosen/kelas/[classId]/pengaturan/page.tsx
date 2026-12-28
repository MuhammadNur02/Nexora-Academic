import type { Metadata } from "next";

import { SectionCard } from "@/components/shared/section-card";
import { WeightsForm } from "@/features/teaching";
import { getGradeLockState, getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Bobot Nilai" };

export default async function TeachingWeightsPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/pengaturan">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const lock = await getGradeLockState(c.id);
  return (
    <SectionCard
      title="Bobot komponen nilai"
      description="Nilai akhir = Σ(komponen × bobot). Perubahan menghitung ulang nilai yang belum final."
    >
      <WeightsForm
        classId={c.id}
        locked={lock.locked}
        initial={{
          assignment: Number(c.weight_assignment),
          mid: Number(c.weight_mid),
          final: Number(c.weight_final),
          attendance: Number(c.weight_attendance),
        }}
      />
    </SectionCard>
  );
}
