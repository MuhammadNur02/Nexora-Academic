import "server-only";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { siteConfig } from "@/config/site";
import { formatGpa, formatNumber } from "@/lib/format";
import { IdentityRows, Letterhead, pdf, PdfFooter } from "@/lib/pdf/kit";

import type { Transcript } from "../queries";

const s = StyleSheet.create({
  cNo: { width: 22, paddingHorizontal: 4 },
  cCode: { width: 56 },
  cName: { flex: 1, paddingRight: 6 },
  cNum: { width: 42, textAlign: "right", paddingRight: 4 },
  summary: { marginTop: 14, flexDirection: "row", justifyContent: "flex-end", gap: 24 },
});

export function TranscriptDocument({ data, printedAt }: { data: Transcript; printedAt: Date }) {
  const st = data.student;
  const program = st.study_programs;
  const periodName = new Map(data.periods.map((p) => [p.code, p.name]));
  const groups = [...new Set(data.courses.map((c) => c.periodCode))];
  let no = 0;

  return (
    <Document title={`Transkrip ${st.full_name}`} author={siteConfig.university} creator={siteConfig.name}>
      <Page size="A4" style={pdf.page}>
        <Letterhead
          subtitle={`${program?.faculties?.name ?? ""}${program ? ` · Program Studi ${program.degree} ${program.name}` : ""}`}
        />

        <Text style={pdf.title}>TRANSKRIP NILAI AKADEMIK</Text>

        <IdentityRows
          rows={[
            ["Nama", st.full_name],
            ["NIM", st.nim ?? "–"],
            ["Program Studi", program ? `${program.degree} ${program.name}` : "–"],
            ["Angkatan", st.entry_year ? String(st.entry_year) : "–"],
          ]}
        />

        <View style={pdf.table}>
          <View style={pdf.tr} fixed>
            <Text style={[pdf.th, s.cNo]}>No</Text>
            <Text style={[pdf.th, s.cCode]}>Kode</Text>
            <Text style={[pdf.th, s.cName]}>Mata Kuliah</Text>
            <Text style={[pdf.th, s.cNum]}>SKS</Text>
            <Text style={[pdf.th, s.cNum]}>Huruf</Text>
            <Text style={[pdf.th, s.cNum]}>Bobot</Text>
            <Text style={[pdf.th, s.cNum]}>SKS×B</Text>
          </View>
          {groups.map((code) => (
            <View key={code}>
              <Text style={pdf.band}>{periodName.get(code) ?? code}</Text>
              {data.courses
                .filter((c) => c.periodCode === code)
                .map((c) => {
                  no += 1;
                  return (
                    <View key={c.enrollmentId} style={pdf.tr} wrap={false}>
                      <Text style={s.cNo}>{no}</Text>
                      <Text style={s.cCode}>{c.courseCode}</Text>
                      <Text style={s.cName}>{c.courseName}</Text>
                      <Text style={s.cNum}>{c.credits}</Text>
                      <Text style={s.cNum}>{c.letter ?? "–"}</Text>
                      <Text style={s.cNum}>{formatGpa(c.gradePoint)}</Text>
                      <Text style={s.cNum}>{formatNumber((c.gradePoint ?? 0) * c.credits)}</Text>
                    </View>
                  );
                })}
            </View>
          ))}
        </View>

        <View style={s.summary} wrap={false}>
          <View>
            <Text style={pdf.sumLabel}>Total SKS lulus</Text>
            <Text style={pdf.sumValue}>{data.totalCredits}</Text>
          </View>
          <View>
            <Text style={pdf.sumLabel}>IPK</Text>
            <Text style={pdf.sumValue}>{formatGpa(data.ipk)}</Text>
          </View>
          <View>
            <Text style={pdf.sumLabel}>Predikat</Text>
            <Text style={pdf.sumValue}>{data.predicate ?? "–"}</Text>
          </View>
        </View>

        <Text style={pdf.note}>
          Dokumen ini dicetak dari {siteConfig.name} sebagai transkrip sementara. Transkrip resmi diterbitkan
          BAAK {siteConfig.universityShort} dengan tanda tangan dan stempel. Mata kuliah yang diulang dihitung
          dengan nilai terbaik.
        </Text>

        <PdfFooter printedAt={printedAt} />
      </Page>
    </Document>
  );
}
