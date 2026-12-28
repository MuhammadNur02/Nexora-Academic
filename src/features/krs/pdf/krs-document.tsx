import "server-only";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { siteConfig } from "@/config/site";
import { formatClock, formatDate, formatDateTime } from "@/lib/format";
import { IdentityRows, Letterhead, pdf, PDF_COLOR, PdfFooter } from "@/lib/pdf/kit";
import { dayLabel } from "@/lib/schedule";

import type { KrsDocumentData } from "../queries";

const s = StyleSheet.create({
  cNo: { width: 22, paddingHorizontal: 4 },
  cCode: { width: 50 },
  cName: { flex: 1, paddingRight: 6 },
  cCls: { width: 34 },
  cSched: { width: 104 },
  cRoom: { width: 88 },
  cSks: { width: 30, textAlign: "right", paddingRight: 4 },
  lect: { color: PDF_COLOR.muted, fontSize: 7.5, marginTop: 1 },
  total: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLOR.border,
  },
  totalText: { fontFamily: "Helvetica-Bold", paddingRight: 4 },
  sign: { marginTop: 28, flexDirection: "row", justifyContent: "space-between" },
  signBox: { width: 200 },
  signName: { marginTop: 42, fontFamily: "Helvetica-Bold" },
  approved: { color: PDF_COLOR.brand, fontFamily: "Helvetica-Bold", marginTop: 4 },
});

export function KrsDocument({ data, printedAt }: { data: KrsDocumentData; printedAt: Date }) {
  const st = data.student;
  const program = st.study_programs;
  const approver = data.reviewer ?? data.advisor;

  return (
    <Document
      title={`KRS ${st.full_name} ${data.period?.name ?? ""}`}
      author={siteConfig.university}
      creator={siteConfig.name}
    >
      <Page size="A4" style={pdf.page}>
        <Letterhead
          subtitle={`${program?.faculties?.name ?? ""}${program ? ` · Program Studi ${program.degree} ${program.name}` : ""}`}
        />
        <Text style={pdf.title}>KARTU RENCANA STUDI</Text>

        <IdentityRows
          rows={[
            ["Nama", st.full_name],
            ["NIM", st.nim ?? "–"],
            ["Program Studi", program ? `${program.degree} ${program.name}` : "–"],
            ["Periode", data.period?.name ?? "–"],
            ["Semester", st.current_semester ? String(st.current_semester) : "–"],
            ["Dosen Wali", data.advisor?.full_name ?? "–"],
          ]}
        />

        <View style={pdf.table}>
          <View style={pdf.tr} fixed>
            <Text style={[pdf.th, s.cNo]}>No</Text>
            <Text style={[pdf.th, s.cCode]}>Kode</Text>
            <Text style={[pdf.th, s.cName]}>Mata Kuliah / Dosen</Text>
            <Text style={[pdf.th, s.cCls]}>Kelas</Text>
            <Text style={[pdf.th, s.cSched]}>Jadwal</Text>
            <Text style={[pdf.th, s.cRoom]}>Ruang</Text>
            <Text style={[pdf.th, s.cSks]}>SKS</Text>
          </View>
          {data.items.map((c, i) => (
            <View key={`${c.code}-${c.className}`} style={pdf.tr} wrap={false}>
              <Text style={s.cNo}>{i + 1}</Text>
              <Text style={s.cCode}>{c.code}</Text>
              <View style={s.cName}>
                <Text>{c.name}</Text>
                {c.lecturer && <Text style={s.lect}>{c.lecturer}</Text>}
              </View>
              <Text style={s.cCls}>{c.className}</Text>
              <Text style={s.cSched}>
                {dayLabel[c.day]}, {formatClock(c.startTime)}–{formatClock(c.endTime)}
              </Text>
              <Text style={s.cRoom}>{c.room}</Text>
              <Text style={s.cSks}>{c.credits}</Text>
            </View>
          ))}
          <View style={s.total}>
            <Text style={s.totalText}>
              Total {data.totalCredits} SKS (batas {data.maxCredits} SKS)
            </Text>
          </View>
        </View>

        <View style={s.sign} wrap={false}>
          <View style={s.signBox}>
            <Text>Mahasiswa,</Text>
            {data.submittedAt && (
              <Text style={pdf.sumLabel}>Diajukan {formatDateTime(data.submittedAt)} WIB</Text>
            )}
            <Text style={s.signName}>{st.full_name}</Text>
            <Text>NIM {st.nim ?? "–"}</Text>
          </View>
          <View style={s.signBox}>
            <Text>Disetujui Dosen Wali,</Text>
            {data.reviewedAt && <Text style={s.approved}>DISETUJUI · {formatDate(data.reviewedAt)}</Text>}
            <Text style={s.signName}>{approver?.full_name ?? "–"}</Text>
            <Text>NIDN {approver?.nidn ?? "–"}</Text>
          </View>
        </View>

        <Text style={pdf.note}>
          Persetujuan tercatat secara elektronik di {siteConfig.name} (ID KRS {data.id}). Dokumen ini sah
          tanpa tanda tangan basah untuk keperluan internal {siteConfig.universityShort}.
        </Text>

        <PdfFooter printedAt={printedAt} />
      </Page>
    </Document>
  );
}
