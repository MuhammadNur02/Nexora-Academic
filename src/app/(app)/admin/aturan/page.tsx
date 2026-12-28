import type { Metadata } from "next";

import { AcademicRulesEditor } from "@/features/academic-rules";
import { getAcademicRules } from "@/features/academic-rules/queries";
import { AdminPageHeader, AdminStats } from "@/features/admin";
import { requireRole } from "@/lib/auth";
import { formatDateTime, formatGpa } from "@/lib/format";

export const metadata: Metadata = { title: "Aturan Akademik" };

export default async function AdminRulesPage() {
  await requireRole("admin");
  const rules = await getAcademicRules();
  const top = rules.scale[0];
  const maxCredits = Math.max(...rules.limits.map((l) => l.maxCredits));
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Aturan Akademik"
        description="Skala nilai, batas SKS, dan syarat yang dipakai seluruh portal. Setiap perubahan tercatat di log aktivitas."
      />
      <AdminStats
        items={[
          {
            label: "Tingkat nilai",
            value: rules.scale.length,
            sub: top ? `${top.letter} mulai ${formatGpa(top.minScore)}` : undefined,
          },
          {
            label: "Batas SKS tertinggi",
            value: `${maxCredits} SKS`,
            sub: `Mahasiswa baru ${rules.settings.defaultMaxCredits} SKS`,
          },
          {
            label: "Minimal kehadiran UAS",
            value: `${rules.settings.examMinAttendance}%`,
            sub: "Syarat kartu ujian",
          },
          {
            label: "Terakhir diubah",
            value: rules.settings.updatedAt ? formatDateTime(rules.settings.updatedAt) : "—",
            sub: `Ambang EDOM ${rules.settings.edomMinResponses} responden`,
          },
        ]}
      />
      <AcademicRulesEditor rules={rules} />
    </div>
  );
}
