import { renderToBuffer } from "@react-pdf/renderer";
import { NextResponse } from "next/server";

import { getTranscript } from "@/features/grades/queries";
import { TranscriptDocument } from "@/features/grades/pdf/transcript-document";
import { getCurrentProfile } from "@/lib/auth";
import { pdfHeaders } from "@/lib/pdf/kit";

/** FR-KHS-05: Export PDF transkrip milik sendiri. Data lewat sesi user → dibatasi RLS. */
export async function GET() {
  const profile = await getCurrentProfile();
  if (!profile) return NextResponse.json({ error: "Sesi berakhir, silakan login ulang" }, { status: 401 });
  if (profile.role !== "mahasiswa") return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });

  const data = await getTranscript(profile);
  const pdf = await renderToBuffer(<TranscriptDocument data={data} printedAt={new Date()} />);
  const nim = data.student.nim ?? "mahasiswa";

  return new NextResponse(new Uint8Array(pdf), { headers: pdfHeaders(`Transkrip-${nim}.pdf`) });
}
