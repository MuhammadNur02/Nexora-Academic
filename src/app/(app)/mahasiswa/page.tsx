import type { Metadata } from "next";

import { StudentDashboard } from "@/features/dashboard";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard Mahasiswa" };

export default async function MahasiswaDashboardPage() {
  const profile = await requireRole("mahasiswa");
  return <StudentDashboard profile={profile} />;
}
