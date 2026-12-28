import type { Metadata } from "next";

import { AdminDashboard } from "@/features/dashboard";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard Admin" };

export default async function AdminDashboardPage() {
  await requireRole("admin");
  return <AdminDashboard />;
}
