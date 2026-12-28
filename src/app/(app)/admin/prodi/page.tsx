import type { Metadata } from "next";

import { AdminPageHeader, ProgramManager } from "@/features/admin";
import { getFacultiesWithPrograms } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Fakultas & Prodi" };

export default async function AdminProgramsPage() {
  await requireRole("admin");
  const faculties = await getFacultiesWithPrograms();
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Fakultas & Program Studi"
        description="Struktur akademik Nexora Institute of Technology."
      />
      <ProgramManager faculties={faculties} />
    </div>
  );
}
