import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";

import { EdomForm } from "@/features/edom";
import { getEdomQuestions, getStudentEdomClass } from "@/features/edom/queries";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Isi EDOM" };

export default async function StudentEdomFormPage({ params }: PageProps<"/mahasiswa/edom/[classId]">) {
  const { classId } = await params;
  if (!z.uuid().safeParse(classId).success) notFound();
  const profile = await requireRole("mahasiswa");
  const [c, questions] = await Promise.all([getStudentEdomClass(profile, classId), getEdomQuestions()]);
  if (!c) notFound();
  if (c.submittedAt || !c.period.open) redirect("/mahasiswa/edom");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/mahasiswa/edom"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground"
      >
        <RiArrowLeftLine size={16} aria-hidden />
        Daftar EDOM
      </Link>
      <header className="space-y-1.5">
        <p className="text-[13px] font-semibold text-muted-foreground">
          {c.code} · Kelas {c.className} · {c.period.name}
        </p>
        <h1 className="font-display text-[28px] leading-tight font-semibold md:text-[32px]">{c.name}</h1>
        <p className="text-[14px] text-muted-foreground">Dosen pengampu: {c.lecturer}</p>
      </header>
      <EdomForm classId={c.classId} questions={questions} />
    </div>
  );
}
