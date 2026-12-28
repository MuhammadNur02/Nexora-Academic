import "server-only";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { siteConfig } from "@/config/site";
import { formatClock, formatDate } from "@/lib/format";
import { IdentityRows, Letterhead, pdf, PDF_COLOR, PdfFooter } from "@/lib/pdf/kit";
import { dayLabel } from "@/lib/schedule";

import type { ExamCardData } from "../queries";
import { EXAM } from "../rules";

const s = StyleSheet.create({
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  numberBox: {
    borderWidth: 1,
    borderColor: PDF_COLOR.border,
    borderRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: "flex-end",
  },
  numberLabel: { color: PDF_COLOR.muted, fontSize: 7 },
  number: { fontFamily: "Helvetica-Bold", fontSize: 10, marginTop: 2 },
  cNo: { width: 22, paddingHorizontal: 4 },
  cCode: { width: 48 },
  cName: { flex: 1, paddingRight: 6 },
  cSched: { width: 110 },
  cRoom: { width: 86 },
  cAtt: { width: 46, textAlign: "right" },
  cSign: { width: 74, textAlign: "center" },
  lect: { color: PDF_COLOR.muted, fontSize: 7.5, marginTop: 1 },
  bad: { color: PDF_COLOR.danger, fontFamily: "Helvetica-Bold", fontSize: 7 },
  signLine: { borderBottomWidth: 1, borderBottomColor: PDF_COLOR.border, marginHorizontal: 8, height: 14 },
  rules: { marginTop: 16, fontSize: 8, lineHeight: 1.45 },
  rulesTitle: { fontFamily: "Helvetica-Bold", marginBottom: 3 },
  sign: { marginTop: 22, flexDirection: "row", justifyContent: "flex-end" },
  signBox: { width: 210 },
  signName: { marginTop: 40, fontFamily: "Helvetica-Bold" },
});

export function ExamCardDocument({ data, printedAt }: { data: ExamCardData; printedAt: Date }) {
  const exam = EXAM[data.exam];
  const st = data.student;
  const windowText = data.window
    ? `${formatDate(data.window.start)} – ${formatDate(data.window.end)}`
    : "Sesuai kalender akademik";

  return (
    <Document
      title={`Kartu ${exam.short} ${st.name} ${data.period.name}`}
      author={siteConfig.university}
      creator={siteConfig.name}
    >
      <Page size="A4" style={pdf.page}>
        <Letterhead subtitle={`Biro Administrasi Akademik · ${data.period.name}`} />
        <Text style={pdf.title}>KARTU PESERTA {exam.label.toUpperCase()}</Text>

        <View style={s.head}>
          <View>
            <IdentityRows
              rows={[
                ["Nama", st.name],
                ["NIM", st.nim ?? "–"],
                ["Program Studi", st.program ?? "–"],
                ["Semester", st.semester ? String(st.semester) : "–"],
                ["Masa ujian", windowText],
              ]}
            />
          </View>
          <View style={s.numberBox}>
            <Text style={s.numberLabel}>No. kartu</Text>
            <Text style={s.number}>{data.number}</Text>
          </View>
        </View>

        <View style={pdf.table}>
          <View style={pdf.tr} fixed>
            <Text style={[pdf.th, s.cNo]}>No</Text>
            <Text style={[pdf.th, s.cCode]}>Kode</Text>
            <Text style={[pdf.th, s.cName]}>Mata Kuliah / Dosen</Text>
            <Text style={[pdf.th, s.cSched]}>Jadwal (pertemuan {exam.meeting})</Text>
            <Text style={[pdf.th, s.cRoom]}>Ruang</Text>
            <Text style={[pdf.th, s.cAtt]}>Hadir</Text>
            <Text style={[pdf.th, s.cSign]}>Paraf pengawas</Text>
          </View>
          {data.items.map((c, i) => (
            <View key={c.classId} style={pdf.tr} wrap={false}>
              <Text style={s.cNo}>{i + 1}</Text>
              <Text style={s.cCode}>{c.code}</Text>
              <View style={s.cName}>
                <Text>
                  {c.name} ({c.className})
                </Text>
                {c.lecturer && <Text style={s.lect}>{c.lecturer}</Text>}
              </View>
              <Text style={s.cSched}>
                {dayLabel[c.day]}, {formatClock(c.startTime)}–{formatClock(c.endTime)}
              </Text>
              <Text style={s.cRoom}>{c.room}</Text>
              <Text style={s.cAtt}>{c.percent === null ? "–" : `${c.percent}%`}</Text>
              <View style={s.cSign}>
                {c.eligible ? <View style={s.signLine} /> : <Text style={s.bad}>TIDAK MEMENUHI SYARAT</Text>}
              </View>
            </View>
          ))}
        </View>

        <View style={s.rules} wrap={false}>
          <Text style={s.rulesTitle}>Ketentuan</Text>
          <Text>
            1. Kartu ini wajib dibawa bersama kartu tanda mahasiswa dan ditunjukkan kepada pengawas.
          </Text>
          <Text>
            2. Syarat mengikuti {exam.short}: kehadiran minimal {data.minPercent}% (hadir, izin, dan sakit
            dihitung hadir).
          </Text>
          <Text>
            3. Mata kuliah bertanda &quot;tidak memenuhi syarat&quot; tidak dapat diikuti; hubungi dosen
            pengampu atau BAAK.
          </Text>
          <Text>4. Peserta hadir 15 menit sebelum ujian dimulai sesuai jadwal kuliah pada minggu ujian.</Text>
        </View>

        <View style={s.sign} wrap={false}>
          <View style={s.signBox}>
            <Text>Biro Administrasi Akademik,</Text>
            <Text style={pdf.sumLabel}>Diterbitkan otomatis {formatDate(printedAt)}</Text>
            <Text style={s.signName}>{siteConfig.university}</Text>
          </View>
        </View>

        <Text style={pdf.note}>
          Kelayakan dihitung dari rekap absensi {siteConfig.name} saat kartu dicetak. Bila ada koreksi
          absensi, cetak ulang kartu sebelum ujian.
        </Text>
        <PdfFooter printedAt={printedAt} />
      </Page>
    </Document>
  );
}
