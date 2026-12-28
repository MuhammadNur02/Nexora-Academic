import type { Metadata } from "next";

import { AdminPageHeader, CampusAnnouncements } from "@/features/admin";
import { getCampusAnnouncements } from "@/features/admin/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Pengumuman Kampus" };

export default async function AdminAnnouncementsPage() {
  await requireRole("admin");
  const items = await getCampusAnnouncements();
  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pengumuman Kampus"
        description="Informasi BAAK untuk seluruh civitas, mahasiswa, atau dosen."
      />
      <CampusAnnouncements items={items} />
    </div>
  );
}
