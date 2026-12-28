import type { UserRole } from "@/config/nav";

/** Kategori notifikasi (sinkron dengan public.notification_category di DB). */
export const NOTIFICATION_CATEGORIES = [
  "tugas",
  "nilai",
  "kuis",
  "forum",
  "krs",
  "pengumuman",
  "absensi",
  "perwalian",
  "legalisir",
  "edom",
] as const;
export type NotificationCategory = (typeof NOTIFICATION_CATEGORIES)[number];

export const CATEGORY_INFO: Record<NotificationCategory, { label: string; hint: string }> = {
  tugas: { label: "Tugas", hint: "Tugas baru & hasil penilaian tugas" },
  nilai: { label: "Nilai akhir", hint: "Nilai mata kuliah difinalkan dosen" },
  kuis: { label: "Kuis & ujian", hint: "Kuis atau ujian baru dibuka" },
  forum: { label: "Forum diskusi", hint: "Diskusi baru, balasan, dan jawaban" },
  krs: { label: "KRS", hint: "Pengajuan dan hasil persetujuan KRS" },
  pengumuman: { label: "Pengumuman kelas", hint: "Pengumuman dari dosen pengampu" },
  absensi: { label: "Absensi", hint: "Sesi absensi dibuka" },
  perwalian: { label: "Jadwal perwalian", hint: "Jadwal perwalian dari dosen wali" },
  legalisir: { label: "Legalisir transkrip", hint: "Perubahan status permohonan legalisir" },
  edom: { label: "Evaluasi dosen (EDOM)", hint: "Pengingat saat kuesioner EDOM dibuka" },
};

/** Kategori yang memang bisa diterima tiap peran. */
export const CATEGORIES_FOR_ROLE: Record<UserRole, NotificationCategory[]> = {
  mahasiswa: [
    "tugas",
    "nilai",
    "kuis",
    "forum",
    "krs",
    "pengumuman",
    "absensi",
    "perwalian",
    "legalisir",
    "edom",
  ],
  dosen: ["krs", "forum"],
  admin: [],
};
