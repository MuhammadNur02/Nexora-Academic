import "server-only";

import { readFileSync } from "node:fs";
import path from "node:path";

import { Font, Image, StyleSheet, Text, View } from "@react-pdf/renderer";

import { siteConfig } from "@/config/site";
import { formatDate } from "@/lib/format";

/**
 * Kit dokumen PDF resmi (transkrip, KRS): kop Nexora, baris identitas, footer halaman.
 * react-pdf tidak membaca CSS variable → warna brand ditulis langsung (sama dengan token --primary).
 */
// Jangan memenggal kata dengan tanda hubung ("Lab Mi-croteaching"): pindahkan utuh ke baris baru
Font.registerHyphenationCallback((word) => [word]);

export const PDF_COLOR = {
  brand: "#C2540A",
  muted: "#6E6E73",
  border: "#E5E5EA",
  ink: "#1D1D1F",
  band: "#F5F5F7",
  danger: "#B42318",
};

/**
 * Logo dibaca dari public/ sebagai Buffer: path Windows ("C:\…") di `src` disalahartikan
 * react-pdf sebagai URL sehingga gambar hilang tanpa error.
 */
const LOGO = {
  data: readFileSync(path.join(process.cwd(), "public", siteConfig.logo.mark)),
  format: "png" as const,
};

export const pdf = StyleSheet.create({
  page: { padding: 40, fontSize: 9, fontFamily: "Helvetica", color: PDF_COLOR.ink },
  kop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 2,
    borderBottomColor: PDF_COLOR.brand,
    paddingBottom: 10,
    marginBottom: 14,
  },
  mark: { width: 46, height: 46 / siteConfig.logo.markRatio },
  univ: { fontSize: 15, fontFamily: "Helvetica-Bold", color: PDF_COLOR.brand },
  sub: { fontSize: 9, color: PDF_COLOR.muted, marginTop: 2 },
  title: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    marginBottom: 12,
    letterSpacing: 1,
  },
  idRow: { flexDirection: "row", marginBottom: 3 },
  idLabel: { width: 90, color: PDF_COLOR.muted },
  table: { marginTop: 12, borderTopWidth: 1, borderTopColor: PDF_COLOR.border },
  tr: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: PDF_COLOR.border,
    paddingVertical: 2.5,
  },
  th: { fontFamily: "Helvetica-Bold", color: PDF_COLOR.muted, fontSize: 8 },
  band: {
    backgroundColor: PDF_COLOR.band,
    paddingVertical: 4,
    paddingHorizontal: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
  },
  sumLabel: { color: PDF_COLOR.muted, fontSize: 8 },
  sumValue: { fontSize: 13, fontFamily: "Helvetica-Bold" },
  note: { marginTop: 24, color: PDF_COLOR.muted, fontSize: 7.5, lineHeight: 1.4 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    color: PDF_COLOR.muted,
    fontSize: 7,
  },
});

export function Letterhead({ subtitle }: { subtitle: string }) {
  return (
    <View style={pdf.kop}>
      {siteConfig.logo.hasOfficialLogo && (
        // eslint-disable-next-line jsx-a11y/alt-text -- Image react-pdf, bukan <img> HTML
        <Image src={LOGO} style={pdf.mark} />
      )}
      <View>
        <Text style={pdf.univ}>{siteConfig.university.toUpperCase()}</Text>
        <Text style={pdf.sub}>{subtitle}</Text>
      </View>
    </View>
  );
}

export function IdentityRows({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <>
      {rows.map(([k, v]) => (
        <View key={k} style={pdf.idRow}>
          <Text style={pdf.idLabel}>{k}</Text>
          <Text>: {v}</Text>
        </View>
      ))}
    </>
  );
}

export function PdfFooter({ printedAt }: { printedAt: Date }) {
  return (
    <View style={pdf.footer} fixed>
      <Text>
        Dicetak {formatDate(printedAt)} · {siteConfig.name}
      </Text>
      <Text render={({ pageNumber, totalPages }) => `Halaman ${pageNumber} dari ${totalPages}`} />
    </View>
  );
}

/** Header respons unduhan PDF (nama file aman: hanya alfanumerik, titik, tanda hubung). */
export function pdfHeaders(fileName: string): HeadersInit {
  const safe = fileName.replace(/[^A-Za-z0-9._-]/g, "_");
  return {
    "content-type": "application/pdf",
    "content-disposition": `attachment; filename="${safe}"`,
    "cache-control": "private, no-store",
  };
}
