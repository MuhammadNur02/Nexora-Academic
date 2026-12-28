import type { Metadata } from "next";

import { LecturerDashboard } from "@/features/dashboard";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard Dosen" };

export default async function DosenDashboardPage() {
  const profile = await requireRole("dosen");
  return <LecturerDashboard profile={profile} />;
}
