import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { ExamCardDocument } from "@/features/exam-card/pdf/exam-card-document";
import { getExamCard } from "@/features/exam-card/queries";
import { EXAM, EXAM_TYPES } from "@/features/exam-card/rules";
import { getCurrentProfile } from "@/lib/auth";
import { pdfHeaders } from "@/lib/pdf/kit";

/** Cetak kartu peserta UTS/UAS milik mahasiswa yang sedang masuk (data lewat RLS sesi sendiri). */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("jenis");
  const jenis = z.enum(EXAM_TYPES).nullable().safeParse(raw);
  if (!jenis.success) return NextResponse.json({ error: "Jenis ujian tidak valid" }, { status: 400 });
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Sesi berakhir, silakan login ulang" }, { status: 401 });
  if (profile.role !== "mahasiswa") {
    return NextResponse.json({ error: "Kartu ujian hanya untuk mahasiswa" }, { status: 403 });
  }
  const data = await getExamCard(profile, jenis.data);
  if (!data) return NextResponse.json({ error: "Tidak ada periode aktif" }, { status: 404 });
  if (data.items.length === 0) {
    return NextResponse.json({ error: "Belum ada mata kuliah dari KRS yang disetujui" }, { status: 409 });
  }
  const pdf = await renderToBuffer(<ExamCardDocument data={data} printedAt={new Date()} />);
  const name = `Kartu-${EXAM[data.exam].short}-${data.student.nim ?? "mahasiswa"}-${data.period.code}.pdf`;
  return new NextResponse(new Uint8Array(pdf), { headers: pdfHeaders(name) });
}
