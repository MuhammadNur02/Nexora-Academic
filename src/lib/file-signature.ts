/**
 * Cek "magic bytes" (T6.2.4): MIME dari browser/Storage hanya deklarasi pengunggah, jadi
 * isi file dicocokkan dengan signature format sesuai ekstensinya. Mencegah mis. `.exe`
 * yang diganti nama menjadi `.pdf` dengan Content-Type palsu.
 */

/** Jumlah byte awal yang perlu dibaca untuk semua pengecekan di bawah. */
export const SIGNATURE_BYTES = 1024;

const ZIP_LOCAL = [0x50, 0x4b, 0x03, 0x04]; // "PK\x03\x04" — docx/pptx/xlsx/zip
const ZIP_EMPTY = [0x50, 0x4b, 0x05, 0x06]; // arsip zip kosong
const OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]; // doc/ppt/xls lama
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

function startsWith(bytes: Uint8Array, sig: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + sig.length) return false;
  return sig.every((b, i) => bytes[offset + i] === b);
}

/** PDF boleh diawali sampah hingga 1024 byte (spesifikasi PDF §7.5.2). */
function hasPdfHeader(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length, SIGNATURE_BYTES) - PDF.length;
  for (let i = 0; i <= limit; i++) if (startsWith(bytes, PDF, i)) return true;
  return false;
}

const CHECKS: Record<string, (b: Uint8Array) => boolean> = {
  pdf: hasPdfHeader,
  docx: (b) => startsWith(b, ZIP_LOCAL),
  pptx: (b) => startsWith(b, ZIP_LOCAL),
  zip: (b) => startsWith(b, ZIP_LOCAL) || startsWith(b, ZIP_EMPTY),
  doc: (b) => startsWith(b, OLE),
  ppt: (b) => startsWith(b, OLE),
  png: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  jpg: (b) => startsWith(b, [0xff, 0xd8, 0xff]),
  jpeg: (b) => startsWith(b, [0xff, 0xd8, 0xff]),
  webp: (b) => startsWith(b, [0x52, 0x49, 0x46, 0x46]) && startsWith(b, [0x57, 0x45, 0x42, 0x50], 8),
};

/** true bila isi file cocok dengan format ekstensinya; ekstensi tak dikenal selalu ditolak. */
export function matchesSignature(ext: string, bytes: Uint8Array): boolean {
  const check = CHECKS[ext.toLowerCase()];
  return check ? check(bytes) : false;
}
