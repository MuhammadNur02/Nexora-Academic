import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";
import { z } from "zod";

import { KrsDocument } from "@/features/krs/pdf/krs-document";
import { getKrsDocument } from "@/features/krs/queries";
import { getCurrentProfile } from "@/lib/auth";
import { pdfHeaders } from "@/lib/pdf/kit";

/**
 * FR-KRS-08 — cetak KRS yang sudah disetujui. Akses lewat sesi user → RLS krs
 * (mahasiswa pemilik, dosen wali, admin); KRS orang lain = 404 (tidak membocorkan keberadaan).
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/krs/[krsId]/pdf">) {
  const { krsId } = await ctx.params;
  if (!z.uuid().safeParse(krsId).success) {
    return NextResponse.json({ error: "KRS tidak ditemukan" }, { status: 404 });
  }
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Sesi berakhir, silakan login ulang" }, { status: 401 });

  const data = await getKrsDocument(krsId);
  if (!data) return NextResponse.json({ error: "KRS tidak ditemukan" }, { status: 404 });
  if (data.status !== "approved") {
    return NextResponse.json({ error: "KRS belum disetujui dosen wali" }, { status: 409 });
  }

  const pdf = await renderToBuffer(<KrsDocument data={data} printedAt={new Date()} />);
  const name = `KRS-${data.student.nim ?? "mahasiswa"}-${data.period?.code ?? ""}.pdf`;
  return new NextResponse(new Uint8Array(pdf), { headers: pdfHeaders(name) });
}
