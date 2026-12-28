import type { Metadata } from "next";

import { AnnouncementManager } from "@/features/teaching";
import { getClassAnnouncements, getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Pengumuman Kelas" };

export default async function TeachingAnnouncementsPage({
  params,
}: PageProps<"/dosen/kelas/[classId]/pengumuman">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const items = await getClassAnnouncements(c.id);
  return <AnnouncementManager classId={c.id} items={items} />;
}
