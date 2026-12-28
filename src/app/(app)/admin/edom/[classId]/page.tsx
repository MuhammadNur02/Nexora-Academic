import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";

import { AdminPageHeader } from "@/features/admin";
import { EdomSummaryView } from "@/features/edom";
import { getEdomSummary } from "@/features/edom/queries";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Detail EDOM" };

export default async function AdminEdomClassPage({ params }: PageProps<"/admin/edom/[classId]">) {
  const { classId } = await params;
  if (!z.uuid().safeParse(classId).success) notFound();
  await requireRole("admin");
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("course_classes")
    .select(
      "id, class_name, courses(code, name), lecturer:profiles!lecturer_id(full_name), academic_periods(code, name)",
    )
    .eq("id", classId)
    .maybeSingle();
  if (!c) notFound();
  const summary = await getEdomSummary(c.id);
  return (
    <div className="space-y-6">
      <Link
        href={`/admin/edom?periode=${c.academic_periods?.code ?? ""}`}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Rekap EDOM
      </Link>
      <AdminPageHeader
        title={`${c.courses?.name ?? "Kelas"} · ${c.class_name}`}
        description={`${c.lecturer?.full_name ?? "—"} · ${c.academic_periods?.name ?? ""}`}
      />
      <EdomSummaryView summary={summary} />
    </div>
  );
}
