/**
 * Aturan file & status tugas — dipakai di client (lapis 1) DAN server action (lapis 2).
 * Lapis 3: bucket `submissions` (allowed_mime_types, file_size_limit) + trigger `handle_submission`.
 */

/** MIME yang diterima per ekstensi. Elemen pertama = MIME kanonik saat browser tidak memberi `file.type`. */
export const EXTENSION_MIME: Record<string, readonly string[]> = {
  pdf: ["application/pdf"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  doc: ["application/msword"],
  zip: ["application/zip", "application/x-zip-compressed"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
};

export type FileRules = { allowedExtensions: readonly string[]; maxFileMb: number };
export type FileLike = { name: string; size: number; type: string };

function baseName(name: string): string {
  return name.split(/[\\/]/).pop() ?? "";
}

export function fileExtension(name: string): string {
  const base = baseName(name);
  const i = base.lastIndexOf(".");
  const ext = i > 0 ? base.slice(i + 1).toLowerCase() : "";
  return /^[a-z0-9]{1,10}$/.test(ext) ? ext : "";
}

/** Daftar ekstensi untuk ditampilkan: "PDF, DOCX, atau ZIP". */
export function formatExtensions(exts: readonly string[]): string {
  const up = exts.map((e) => e.toUpperCase());
  if (up.length <= 1) return up.join("");
  return `${up.slice(0, -1).join(", ")}, atau ${up.at(-1)}`;
}

/** Validasi file terhadap aturan tugas. Mengembalikan pesan galat atau null bila valid. */
export function validateSubmissionFile(file: FileLike, rules: FileRules): string | null {
  const ext = fileExtension(file.name);
  const allowed = rules.allowedExtensions.filter((e) => e in EXTENSION_MIME);
  if (!ext || !allowed.includes(ext)) {
    return `Tipe file tidak diizinkan. Gunakan ${formatExtensions(allowed)}.`;
  }
  // `type` kosong wajar (mis. .docx di sebagian OS) → MIME kanonik dipakai saat upload
  if (file.type && !EXTENSION_MIME[ext]?.includes(file.type)) {
    return "Isi file tidak sesuai dengan ekstensinya.";
  }
  if (file.size <= 0) return "File kosong.";
  if (file.size > rules.maxFileMb * 1024 * 1024) {
    return `Ukuran file melebihi batas ${rules.maxFileMb} MB.`;
  }
  return null;
}

/** MIME yang dikirim ke Storage (bucket menolak MIME di luar daftar). */
export function uploadContentType(file: FileLike): string {
  const ext = fileExtension(file.name);
  const mimes = EXTENSION_MIME[ext] ?? [];
  return file.type && mimes.includes(file.type) ? file.type : (mimes[0] ?? "application/octet-stream");
}

/** Nama file aman untuk path Storage; nama asli tetap disimpan di `submissions.file_name`. */
export function safeFileName(name: string): string {
  const ext = fileExtension(name);
  const file = baseName(name);
  const base = (ext ? file.slice(0, -(ext.length + 1)) : file)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
  return `${base || "berkas"}${ext ? `.${ext}` : ""}`;
}

/** FR-TGS-03: `{assignment_id}/{student_id}/{timestamp}-{filename}` */
export function submissionPath(assignmentId: string, studentId: string, fileName: string, now = Date.now()) {
  return `${assignmentId}/${studentId}/${now}-${safeFileName(fileName)}`;
}

export function isOwnSubmissionPath(path: string, assignmentId: string, studentId: string): boolean {
  const parts = path.split("/");
  return (
    parts.length === 3 &&
    parts[0] === assignmentId &&
    parts[1] === studentId &&
    /^\d{13}-[A-Za-z0-9_.-]+$/.test(parts[2] ?? "")
  );
}

export type SubmissionStatus = "submitted" | "late" | "graded";
export type AssignmentStatus = SubmissionStatus | "pending";

/**
 * Apa yang boleh dilakukan mahasiswa sekarang (FR-TGS-04/05/06).
 * - `graded` → terkunci
 * - lewat deadline & `allow_late = false` → ditutup
 */
export function submissionWindow(
  a: { dueAt: string; allowLate: boolean },
  status: AssignmentStatus,
  nowMs: number,
): { canSubmit: boolean; willBeLate: boolean; reason: "graded" | "closed" | null } {
  if (status === "graded") return { canSubmit: false, willBeLate: false, reason: "graded" };
  const past = nowMs > new Date(a.dueAt).getTime();
  if (past && !a.allowLate) return { canSubmit: false, willBeLate: false, reason: "closed" };
  return { canSubmit: true, willBeLate: past, reason: null };
}
