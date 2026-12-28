import type { Metadata } from "next";

import { EdomSummaryView } from "@/features/edom";
import { getEdomSummary } from "@/features/edom/queries";
import { getTeachingClass } from "@/features/teaching/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "EDOM Kelas" };

export default async function TeachingEdomPage({ params }: PageProps<"/dosen/kelas/[classId]/edom">) {
  const { classId } = await params;
  const profile = await requireRole("dosen");
  const c = await getTeachingClass(classId, profile.id);
  const summary = await getEdomSummary(c.id);
  return <EdomSummaryView summary={summary} />;
}
