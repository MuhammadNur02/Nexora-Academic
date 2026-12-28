# PRD — Sevima Unisvet / Ivet Academic
**Learning Management System & Portal Akademik Universitas Ivet Semarang**

| Atribut | Nilai |
|---|---|
| Versi dokumen | 1.0.0 |
| Tanggal | 25 Desember 2026 |
| Status | Draft — siap dipakai sebagai acuan Fase 1 |
| Dokumen terkait | [Skill.md](Skill.md) · [Agent.md](Agent.md) · [Task.md](Task.md) |

---

## 1. Ringkasan Produk

**Ivet Academic** adalah platform web terpadu yang menggabungkan **Portal Akademik** (KRS, KHS, transkrip, perwalian) dan **Learning Management System** (materi, tugas, absensi, nilai) untuk Universitas Ivet Semarang (Unisvet). Platform dibangun dengan estetika Apple (bersih, lega, rounded, glassmorphism) berpadu warna identitas Unisvet (Maroon `#8B0000` + aksen Gold `#F5C518`).

### 1.1 Masalah yang Diselesaikan
1. Proses KRS dan perwalian masih manual/terfragmentasi — rawan bentrok jadwal dan kelebihan SKS.
2. Materi, tugas, dan nilai tersebar di banyak kanal (WhatsApp, Google Drive, email).
3. Absensi kertas sulit direkap dan rawan titip absen.
4. Mahasiswa tidak punya gambaran real-time IPK/IPS, progres SKS, dan deadline.

### 1.2 Tujuan & Metrik Keberhasilan
| Tujuan | KPI | Target |
|---|---|---|
| Digitalisasi KRS | % KRS diajukan & disetujui lewat sistem | ≥ 95% per semester |
| Adopsi LMS | % kelas aktif yang mengunggah ≥ 1 materi/minggu | ≥ 80% |
| Pengumpulan tugas | % tugas dikumpulkan via platform | ≥ 90% |
| Absensi digital | % pertemuan dengan sesi absensi token/QR | ≥ 85% |
| Performa | LCP halaman dashboard (4G) | < 2,5 detik |
| Kualitas | Lighthouse Accessibility | ≥ 95 |

### 1.3 Ruang Lingkup
**In-scope (v1):** Auth, RBAC 3 peran, Role Switcher (mode demo), Dashboard Mahasiswa & Dosen, KRS + validasi + approval, KHS + grafik + transkrip, Perkuliahan & Materi (pertemuan 1–16), Tugas & Submission (Supabase Storage), Gradebook, Absensi Token/QR, Pengumuman (kampus & kelas), Notifikasi in-app, Dark/Light mode, Admin Akademik minimal (master data).

**Out-of-scope (v1):** Pembayaran UKT, integrasi PDDikti/Feeder, ujian online berbasis soal (CBT), video conference bawaan, aplikasi mobile native, chat real-time antar pengguna.

---

## 2. Persona & Peran (RBAC)

| Peran | Kode | Deskripsi | Prioritas |
|---|---|---|---|
| Mahasiswa | `mahasiswa` | Mengikuti perkuliahan, mengisi KRS, mengumpulkan tugas, absen | **Utama** |
| Dosen | `dosen` | Mengajar kelas, mengelola materi/tugas/nilai/absensi, menjadi Dosen Wali | **Utama** |
| Admin Akademik (BAAK) | `admin` | Mengelola master data (prodi, periode, mata kuliah, kelas, akun, plotting dosen wali) | Pendukung |

> Satu akun = satu peran. Dosen otomatis berperan sebagai **Dosen Wali** bila ada mahasiswa dengan `advisor_id` = id dosen tersebut.

### 2.1 Persona
- **Rina (Mahasiswa S1 semester 5)** — mengakses dari HP di sela kuliah; butuh melihat jadwal hari ini, deadline, dan check-in absensi dengan cepat.
- **Pak Budi (Dosen, juga Dosen Wali 30 mahasiswa)** — mengajar 4 kelas; butuh input nilai massal, review tugas cepat, approval KRS sekali klik.
- **Bu Sari (Staf BAAK)** — menyiapkan periode akademik, membuka masa KRS, dan plotting kelas.

### 2.2 Matriks Hak Akses (ringkas)

| Resource | Mahasiswa | Dosen | Admin |
|---|---|---|---|
| Profil sendiri | R/U (field terbatas) | R/U (field terbatas) | CRUD semua |
| Mata kuliah & kelas | R (yang ditawarkan) | R (kelas diampu: U bobot nilai) | CRUD |
| KRS | CRUD milik sendiri (selama `draft`) | R + approve/reject mahasiswa bimbingan | R semua |
| Materi | R (kelas yang diikuti) | CRUD (kelas diampu) | R |
| Tugas | R (kelas yang diikuti) | CRUD (kelas diampu) | R |
| Submission | C/R/U milik sendiri (sebelum dinilai) | R + nilai/feedback (kelas diampu) | R |
| Nilai | R milik sendiri (yang sudah final) | CRUD (kelas diampu) | R |
| Sesi absensi | — (check-in via RPC) | CRUD (kelas diampu) | R |
| Rekap absensi | R milik sendiri | R/U (kelas diampu) | R |
| Pengumuman | R | CRUD (kelas diampu) | CRUD (kampus) |

---

## 3. Sitemap

```
/                                   Landing page publik (hero, fitur, CTA login)
/login                              Login email + password (akun dibuat oleh BAAK)
/lupa-password                      Reset password via email
/reset-password                     Form password baru (dari link email)

/mahasiswa                          Dashboard Akademik (Bento Grid)
├── /krs                            KRS periode aktif (pilih kelas, validasi, ajukan)
│   └── /riwayat                    Riwayat KRS per semester (+ cetak PDF)
├── /khs                            KHS per semester + grafik tren IPS/IPK
│   └── /transkrip                  Transkrip kumulatif + export PDF
├── /perkuliahan                    Daftar kelas aktif semester ini
│   └── /[classId]                  Detail kelas: silabus, dosen, pengumuman kelas
│       └── /pertemuan/[n]          Materi pertemuan n (1–16): PDF viewer, video, link
├── /tugas                          Semua tugas (filter: Belum, Terkumpul, Terlambat, Dinilai)
│   └── /[assignmentId]             Detail tugas + upload drag-and-drop + feedback
├── /absensi                        Rekap kehadiran per mata kuliah
│   └── /check-in                   Input kode token / scan QR
└── /profil                         Data diri, foto, ganti password

/dosen                              Dashboard Dosen
├── /kelas                          Daftar kelas yang diampu
│   └── /[classId]                  Ringkasan kelas (tab navigasi)
│       ├── /materi                 Kelola materi per pertemuan (upload PDF/PPT/link video)
│       ├── /pengumuman             Buat/ubah/pin pengumuman kelas
│       ├── /tugas                  Daftar tugas + buat tugas baru
│       │   └── /[assignmentId]     Review submission, nilai, feedback
│       ├── /nilai                  Gradebook (inline editing, kalkulasi otomatis)
│       ├── /absensi                Daftar sesi + buka sesi baru (token/QR + timer)
│       │   └── /[sessionId]        Rekap & ubah status manual
│       └── /peserta                Daftar mahasiswa peserta kelas
├── /perwalian                      Daftar pengajuan KRS mahasiswa bimbingan
│   └── /[krsId]                    Detail KRS + Setujui / Tolak dengan catatan
└── /profil

/admin                              Dashboard BAAK
├── /periode                        Periode akademik + buka/tutup masa KRS
├── /prodi                          Fakultas & program studi
├── /mata-kuliah                    Katalog mata kuliah
├── /kelas                          Penawaran kelas (jadwal, ruang, dosen, kapasitas)
├── /pengguna                       Akun mahasiswa/dosen, plotting dosen wali, import CSV
└── /pengumuman                     Pengumuman kampus

/pengumuman                         Semua pengumuman kampus (semua peran)
/notifikasi                         Pusat notifikasi
/pengaturan                         Tema (terang/gelap/sistem), preferensi notifikasi
```

**Navigasi:** desktop memakai sidebar collapsible + floating pill header (glass). Mobile memakai **Dock Navigation** di bawah (5 item utama per peran). Header berisi: Command Search (`⌘K`), Notifikasi, Theme Toggle, **Role Switcher** (mode demo), Avatar menu.

---

## 4. Kebutuhan Fungsional

Setiap requirement diberi ID `FR-<MODUL>-<NO>` dan **wajib berfungsi end-to-end** (UI → Server Action/RPC → Database dengan RLS → UI terbarui). Tidak boleh ada tombol tanpa aksi.

### 4.1 Auth & Role Switcher (AUTH)
| ID | Requirement |
|---|---|
| FR-AUTH-01 | Login email + password via Supabase Auth; sesi disimpan di cookie (SSR) memakai `@supabase/ssr`. |
| FR-AUTH-02 | Tidak ada pendaftaran publik. Akun dibuat Admin (single / import CSV) → trigger membuat baris `profiles`. |
| FR-AUTH-03 | Lupa & reset password via email magic link Supabase. |
| FR-AUTH-04 | Redirect otomatis setelah login ke `/<role>` sesuai `profiles.role`. Akses ke segmen peran lain → redirect ke dashboard sendiri + toast "Akses ditolak". |
| FR-AUTH-05 | **Role Switcher** di header, aktif hanya bila `NEXT_PUBLIC_DEMO_MODE=true`. Memilih peran → server action melakukan sign-out lalu sign-in ke akun demo peran tersebut (kredensial disimpan di env server). Sesi & RLS tetap asli — tidak memalsukan peran di client. |
| FR-AUTH-06 | Badge "DEMO" gold tampil di header selama mode demo aktif. |
| FR-AUTH-07 | Logout menghapus sesi dan cache TanStack Query. |

### 4.2 Dashboard Mahasiswa (DSM)
| ID | Requirement |
|---|---|
| FR-DSM-01 | Kartu **IPK & IPS** (CountUp animasi) dari view `v_student_cumulative_gpa` & `v_student_semester_gpa`, + delta vs semester lalu. |
| FR-DSM-02 | Kartu **Jadwal Hari Ini** — kelas dari `enrollments` × `course_classes` dengan `day` = hari ini; tandai kelas yang sedang berlangsung ("Sedang berlangsung" + tombol Check-in bila ada sesi absensi terbuka). |
| FR-DSM-03 | Kartu **Progres SKS** — SKS lulus / total SKS kurikulum prodi (default 144) dalam ring progress. |
| FR-DSM-04 | Kartu **Deadline Terdekat** — 5 tugas belum dikumpulkan dengan `due_at` terdekat (Animated List), countdown relatif. |
| FR-DSM-05 | Kartu **Pengumuman** — 5 pengumuman terbaru (kampus + kelas yang diikuti), pinned di atas. |
| FR-DSM-06 | Kartu **Status KRS** periode aktif (draft/diajukan/disetujui/ditolak) dengan CTA ke `/mahasiswa/krs`. |
| FR-DSM-07 | Kartu **Kehadiran** — persentase kehadiran rata-rata semester berjalan; peringatan bila ada mata kuliah < 75%. |

### 4.3 KRS (KRS)
| ID | Requirement |
|---|---|
| FR-KRS-01 | KRS hanya bisa diisi saat `now()` di antara `academic_periods.krs_open_at` dan `krs_close_at` periode aktif. Di luar itu tampil read-only + info jadwal KRS. |
| FR-KRS-02 | Daftar kelas ditawarkan (filter: semester, prodi, hari; search kode/nama) dengan info SKS, dosen, jadwal, ruang, sisa kuota. |
| FR-KRS-03 | Menambah kelas → validasi **client-side** (preview instan) **dan server-side** (fungsi `validate_krs`): (a) bentrok jadwal (hari sama & rentang waktu overlap), (b) mata kuliah yang sama dua kali, (c) melebihi batas SKS, (d) kuota kelas penuh. |
| FR-KRS-04 | Batas SKS berdasarkan IPS semester sebelumnya: IPS ≥ 3,00 → 24; 2,50–2,99 → 21; 2,00–2,49 → 18; < 2,00 → 15; mahasiswa baru (belum ada IPS) → 20. *(Angka dapat dikonfigurasi sesuai Peraturan Akademik Unisvet.)* |
| FR-KRS-05 | Panel ringkasan sticky: total SKS / batas, daftar kelas terpilih, visual timeline mingguan (Senin–Sabtu) yang menyorot bentrok berwarna merah. |
| FR-KRS-06 | Tombol **Ajukan ke Dosen Wali** → RPC `submit_krs` → status `submitted`, notifikasi ke dosen wali. KRS terkunci (read-only) selama `submitted`/`approved`. |
| FR-KRS-07 | Bila `rejected`: tampil catatan dosen wali, KRS kembali bisa diedit lalu diajukan ulang. |
| FR-KRS-08 | **Cetak/Download KRS** (PDF) setelah `approved`: kop Unisvet, identitas mahasiswa, tabel kelas, total SKS, nama dosen wali, tanggal persetujuan. |
| FR-KRS-09 | Saat KRS `approved` → RPC `review_krs` otomatis membuat baris `enrollments` + `grades` kosong untuk tiap kelas. |

### 4.4 KHS, Nilai & Transkrip (KHS)
| ID | Requirement |
|---|---|
| FR-KHS-01 | Pilih semester (dropdown) → tabel nilai: Kode, Mata Kuliah, SKS, Tugas, UTS, UAS, Kehadiran, Nilai Akhir, Huruf, Bobot, SKS×Bobot. |
| FR-KHS-02 | Hanya nilai `is_finalized = true` yang tampil sebagai nilai resmi; nilai belum final tampil "Menunggu" (komponen boleh tampil bila dosen mempublikasikan). |
| FR-KHS-03 | Tabel interaktif: sorting, baris expandable (rincian nilai per tugas), tooltip bobot komponen. |
| FR-KHS-04 | Grafik tren **IPS & IPK per semester** (line/area chart, warna maroon; tooltip). |
| FR-KHS-05 | Halaman Transkrip: seluruh mata kuliah lulus, total SKS, IPK, predikat kelulusan; **Export PDF**. |

### 4.5 Perkuliahan & Materi (MAT)
| ID | Requirement |
|---|---|
| FR-MAT-01 | Daftar kelas aktif (Spotlight Card): nama MK, dosen, jadwal, progres pertemuan (x/16). |
| FR-MAT-02 | Detail kelas: silabus (16 topik dari `courses.syllabus`), info dosen, pengumuman kelas, daftar tugas kelas. |
| FR-MAT-03 | Halaman pertemuan 1–16: daftar materi (PDF inline viewer, PPT/DOCX download, video embed YouTube/Drive, link eksternal). File diakses lewat **signed URL** (berlaku 1 jam). |
| FR-MAT-04 | Navigasi pertemuan sebelumnya/berikutnya + indikator pertemuan yang sudah memiliki materi. |

### 4.6 Tugas & Submission Mahasiswa (TGS)
| ID | Requirement |
|---|---|
| FR-TGS-01 | Daftar tugas lintas kelas dengan filter status: *Belum Dikumpulkan, Submitted, Late, Graded*. |
| FR-TGS-02 | Detail tugas: instruksi (markdown tersanitasi), deadline + countdown, bobot, tipe file diizinkan, ukuran maks. |
| FR-TGS-03 | Upload **drag-and-drop** (atau klik) ke bucket `submissions` path `{assignment_id}/{student_id}/{timestamp}-{filename}`; progress bar; validasi ekstensi, MIME, & ukuran di client **dan** server. Tipe default: PDF, DOCX, ZIP. |
| FR-TGS-04 | Status otomatis: `submitted` bila sebelum `due_at`, `late` bila sesudah (hanya jika `allow_late = true`; jika tidak, upload ditolak). |
| FR-TGS-05 | Mahasiswa dapat mengganti file (resubmit) selama belum dinilai dan (belum lewat deadline atau `allow_late`). File lama dihapus dari storage. |
| FR-TGS-06 | Setelah dinilai: tampil skor, feedback dosen, waktu dinilai; status `graded`; submission terkunci. |

### 4.7 Absensi Mahasiswa (ABS)
| ID | Requirement |
|---|---|
| FR-ABS-01 | Rekap per mata kuliah: jumlah Hadir/Izin/Sakit/Alpha, persentase kehadiran, timeline 16 pertemuan berwarna. |
| FR-ABS-02 | **Check-in mandiri**: input kode token 6 karakter **atau** scan QR (kamera, library `@zxing/browser` / `html5-qrcode`). QR berisi URL `/mahasiswa/absensi/check-in?token=XXXXXX`. |
| FR-ABS-03 | RPC `check_in_attendance(token)` memvalidasi: token cocok, sesi belum kedaluwarsa/ditutup, mahasiswa terdaftar di kelas, belum check-in. Hasil: record `hadir`, `method = token|qr`. |
| FR-ABS-04 | Pesan error spesifik: "Kode tidak valid", "Sesi sudah berakhir", "Anda tidak terdaftar di kelas ini", "Anda sudah tercatat hadir". Rate-limit: maks 5 percobaan gagal / 5 menit per user. |

### 4.8 Dashboard Dosen (DSD)
| ID | Requirement |
|---|---|
| FR-DSD-01 | Jadwal mengajar hari ini + tombol cepat **Buka Absensi** per kelas. |
| FR-DSD-02 | Jumlah submission **belum dinilai** per kelas (klik → halaman review). |
| FR-DSD-03 | Jumlah **KRS menunggu persetujuan** mahasiswa bimbingan (klik → `/dosen/perwalian`). |
| FR-DSD-04 | Statistik singkat: total kelas, total mahasiswa, rata-rata kehadiran kelas. |

### 4.9 Manajemen Kelas & Materi Dosen (KLS)
| ID | Requirement |
|---|---|
| FR-KLS-01 | Upload materi per pertemuan (1–16): file PDF/PPT/PPTX/DOC/DOCX (maks 50 MB) ke bucket `materials` path `{class_id}/{meeting}/{uuid}-{filename}`, atau link video/eksternal (validasi URL). |
| FR-KLS-02 | Ubah judul/deskripsi, urutkan, dan hapus materi (hapus file storage ikut). |
| FR-KLS-03 | Buat/ubah/hapus/pin **pengumuman kelas** → notifikasi in-app ke seluruh peserta. |
| FR-KLS-04 | Lihat daftar peserta (NIM, nama, prodi, % kehadiran). |
| FR-KLS-05 | Atur bobot komponen nilai kelas (Tugas, UTS, UAS, Kehadiran; total harus 100%). |

### 4.10 Manajemen Tugas Dosen (MTG)
| ID | Requirement |
|---|---|
| FR-MTG-01 | Buat tugas: judul, instruksi (markdown editor), pertemuan terkait (opsional), deadline (date-time picker WIB), skor maks, bobot relatif, tipe file diizinkan (multi-select), ukuran maks, izinkan terlambat, status publish. |
| FR-MTG-02 | Ubah/hapus tugas (hapus ditolak bila sudah ada submission → hanya bisa di-unpublish). |
| FR-MTG-03 | Halaman review: tabel peserta × status submission (Belum, Submitted, Late, Graded), preview file (PDF inline, lainnya download via signed URL). |
| FR-MTG-04 | Panel penilaian: input skor (0–skor maks) + feedback; tombol "Simpan & Berikutnya" untuk alur cepat; notifikasi ke mahasiswa. |
| FR-MTG-05 | Download semua submission (ZIP, via route handler server). |

### 4.11 Gradebook (NIL)
| ID | Requirement |
|---|---|
| FR-NIL-01 | Tabel peserta dengan kolom: Rata-rata Tugas (otomatis dari submissions, dapat di-override), UTS, UAS, Kehadiran (otomatis dari attendance_records), Nilai Akhir, Huruf, Bobot. |
| FR-NIL-02 | **Inline editing** (klik sel → input angka, `Tab`/`Enter` pindah sel), validasi 0–100, simpan otomatis dengan optimistic update + indikator tersimpan. |
| FR-NIL-03 | **Input massal**: paste dari Excel (TSV) ke kolom, atau import CSV (NIM, UTS, UAS). |
| FR-NIL-04 | Kalkulasi otomatis di database (trigger `compute_grade`): `total = Σ(komponen × bobot)/100`; konversi huruf via `grade_letter()`. |
| FR-NIL-05 | Tombol **Finalisasi Nilai** (konfirmasi dialog) → `is_finalized = true`, nilai tampil di KHS mahasiswa, notifikasi. Setelah final, perubahan hanya oleh admin. |
| FR-NIL-06 | Export gradebook ke CSV/XLSX. |

### 4.12 Kontrol Absensi Dosen (KAB)
| ID | Requirement |
|---|---|
| FR-KAB-01 | **Buka sesi**: pilih pertemuan (1–16), topik, durasi (5/10/15/30 menit) → RPC `open_attendance_session` membuat token 6 karakter acak (tanpa karakter ambigu `0/O/1/I`). |
| FR-KAB-02 | Layar presentasi (fullscreen): kode token besar + QR code + countdown timer + counter live mahasiswa hadir (Supabase Realtime pada `attendance_records`). |
| FR-KAB-03 | Aksi: **Perpanjang 5 menit**, **Regenerasi token**, **Tutup sesi**. |
| FR-KAB-04 | Saat sesi ditutup/kedaluwarsa, peserta tanpa record otomatis dicatat `alpha` (fungsi `close_attendance_session`). |
| FR-KAB-05 | Rekap sesi: tabel peserta + dropdown ubah status manual (Hadir/Izin/Sakit/Alpha) + catatan; `method = manual`, `updated_by` tercatat. |
| FR-KAB-06 | Rekap kelas: matriks peserta × 16 pertemuan, export CSV. |

### 4.13 Approval KRS / Perwalian (PRW)
| ID | Requirement |
|---|---|
| FR-PRW-01 | Daftar mahasiswa bimbingan + status KRS periode aktif (filter: Menunggu, Disetujui, Ditolak, Belum Mengisi). |
| FR-PRW-02 | Detail KRS: identitas, IPK/IPS terakhir, batas SKS, tabel kelas dipilih, timeline jadwal. |
| FR-PRW-03 | **Setujui** (satu klik + konfirmasi) atau **Tolak dengan catatan** (wajib, min. 10 karakter) → RPC `review_krs` → notifikasi ke mahasiswa. |
| FR-PRW-04 | Bulk approve untuk beberapa KRS sekaligus (checkbox). |

### 4.14 Admin Akademik (ADM) — minimal
| ID | Requirement |
|---|---|
| FR-ADM-01 | CRUD fakultas, prodi, periode akademik (satu periode `is_active`), jadwal masa KRS. |
| FR-ADM-02 | CRUD mata kuliah (+ silabus 16 pertemuan) dan penawaran kelas (dosen, hari, jam, ruang, kuota). Validasi bentrok ruang & bentrok jadwal dosen. |
| FR-ADM-03 | Buat akun (single + import CSV) via Supabase Admin API di server; set peran, NIM/NIDN, prodi, dosen wali. |
| FR-ADM-04 | Pengumuman kampus (audiens: semua / mahasiswa / dosen). |

### 4.15 Notifikasi & Pengumuman (NTF)
| ID | Requirement |
|---|---|
| FR-NTF-01 | Notifikasi in-app (tabel `notifications`) dengan badge gold unread di header; Realtime subscription. |
| FR-NTF-02 | Event pemicu: KRS diajukan/disetujui/ditolak, tugas baru, tugas dinilai, pengumuman baru, nilai difinalisasi, sesi absensi dibuka. |
| FR-NTF-03 | Tandai dibaca (satuan & semua). |

---

## 5. User Flow

### 5.1 Login & Routing
```
[Buka /login] → isi email+password → Supabase signInWithPassword
   ├─ gagal → pesan error inline (tanpa membocorkan apakah email terdaftar)
   └─ sukses → middleware baca profiles.role → redirect /mahasiswa | /dosen | /admin
```

### 5.2 Pengisian & Persetujuan KRS
```
Mahasiswa                                   Sistem                                 Dosen Wali
─────────                                   ──────                                 ──────────
Buka /mahasiswa/krs ───────────────────▶ cek periode aktif & masa KRS
                                         ambil/buat KRS draft, hitung max_sks
Pilih kelas (+) ───────────────────────▶ validasi preview (client) + insert krs_items
                                         (server validate: bentrok/SKS/kuota)
   ◀─ error bentrok? sorot merah di timeline
Klik "Ajukan" ─────────────────────────▶ RPC submit_krs: validasi final
                                         status = submitted, notifikasi ──────────▶ badge di dashboard
                                                                                   Buka /dosen/perwalian/[id]
                                                                                   ├─ Setujui ─▶ RPC review_krs(approve)
                                         status=approved, buat enrollments+grades ◀┘
   ◀─ notifikasi "KRS disetujui" → Download PDF KRS
                                                                                   └─ Tolak + catatan
                                         status=rejected ◀──────────────────────────┘
   ◀─ notifikasi + catatan → edit → ajukan ulang
```

### 5.3 Tugas: Buat → Kumpul → Nilai
```
Dosen: /dosen/kelas/[id]/tugas → "Tugas Baru" → form (Zod) → insert assignments (published)
   → notifikasi ke peserta
Mahasiswa: /mahasiswa/tugas/[id] → drag-drop file → validasi tipe/ukuran
   → upload ke Storage (submissions/{assignment}/{student}/...) → upsert submissions
   → trigger set status submitted|late → toast sukses
Dosen: /dosen/kelas/[id]/tugas/[aid] → buka submission → preview file (signed URL)
   → input skor + feedback → "Simpan & Berikutnya" → status graded → notifikasi mahasiswa
   → trigger recompute rata-rata tugas di grades
```

### 5.4 Absensi Token/QR
```
Dosen: Dashboard → "Buka Absensi" (kelas hari ini) → pilih pertemuan & durasi
   → RPC open_attendance_session → layar token + QR + countdown + counter realtime
Mahasiswa: Dashboard (badge "Absensi dibuka") → /mahasiswa/absensi/check-in
   → ketik token / scan QR → RPC check_in_attendance → ✓ animasi sukses
Sesi berakhir (timer / tombol Tutup) → RPC close_attendance_session → sisa peserta = alpha
Dosen: rekap → ubah status manual (izin/sakit) bila ada surat
```

### 5.5 Input & Finalisasi Nilai
```
Dosen: /dosen/kelas/[id]/nilai → gradebook
   → edit sel UTS/UAS (inline / paste Excel) → upsert grades (optimistic)
   → trigger compute_grade → total, huruf, bobot terbarui → UI sinkron
   → "Finalisasi" → dialog konfirmasi → is_finalized = true → notifikasi
Mahasiswa: /mahasiswa/khs → nilai resmi tampil, IPS/IPK terhitung ulang (view)
```

---

## 6. Skema Database (Supabase PostgreSQL)

### 6.1 Diagram Relasi (ERD ringkas)
```
auth.users 1─1 profiles ──┐ advisor_id (self-ref: mahasiswa → dosen wali)
                          │
faculties 1─N study_programs 1─N profiles (mahasiswa/dosen)
                         └──1─N courses 1─N course_classes N─1 academic_periods
                                               │   └─ lecturer_id → profiles (dosen)
profiles(mhs) 1─N krs N─1 academic_periods     │
                 krs 1─N krs_items N─1 ────────┤
profiles(mhs) 1─N enrollments N─1 ─────────────┤
                 enrollments 1─1 grades        │
                                               ├─1─N materials
                                               ├─1─N announcements (class_id null = kampus)
                                               ├─1─N assignments 1─N submissions N─1 profiles(mhs)
                                               └─1─N attendance_sessions 1─N attendance_records N─1 profiles(mhs)
profiles 1─N notifications
```

### 6.2 Migration SQL Lengkap
> File: `supabase/migrations/20261225000000_init_schema.sql`. Semua tabel di schema `public`, **RLS wajib aktif**. Fungsi `security definer` selalu memakai `set search_path = ''` dan nama ter-kualifikasi.

```sql
-- ============================================================
-- 0. EXTENSIONS & ENUMS
-- ============================================================
create extension if not exists pgcrypto with schema extensions;

create type public.user_role          as enum ('mahasiswa', 'dosen', 'admin');
create type public.semester_type      as enum ('ganjil', 'genap', 'pendek');
create type public.day_of_week        as enum ('senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu');
create type public.krs_status         as enum ('draft', 'submitted', 'approved', 'rejected');
create type public.enrollment_status  as enum ('active', 'dropped', 'completed');
create type public.material_type      as enum ('pdf', 'ppt', 'doc', 'video', 'link', 'other');
create type public.submission_status  as enum ('submitted', 'late', 'graded');
create type public.attendance_status  as enum ('hadir', 'izin', 'sakit', 'alpha');
create type public.attendance_method  as enum ('token', 'qr', 'manual', 'auto');

-- Utility: updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ============================================================
-- 1. MASTER DATA
-- ============================================================
create table public.faculties (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,
  name        text not null,
  created_at  timestamptz not null default now()
);

create table public.study_programs (
  id            uuid primary key default gen_random_uuid(),
  faculty_id    uuid not null references public.faculties(id) on delete restrict,
  code          text not null unique,
  name          text not null,
  degree        text not null check (degree in ('D3', 'D4', 'S1', 'S2')),
  total_credits smallint not null default 144 check (total_credits > 0),
  created_at    timestamptz not null default now()
);

create table public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  role              public.user_role not null default 'mahasiswa',
  full_name         text not null check (char_length(full_name) between 2 and 120),
  email             text not null unique,
  nim               text unique,                 -- mahasiswa
  nidn              text unique,                 -- dosen
  phone             text,
  avatar_url        text,
  study_program_id  uuid references public.study_programs(id) on delete set null,
  advisor_id        uuid references public.profiles(id) on delete set null, -- dosen wali
  entry_year        smallint check (entry_year between 2000 and 2100),
  current_semester  smallint check (current_semester between 1 and 14),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on public.profiles (role);
create index on public.profiles (advisor_id);
create index on public.profiles (study_program_id);
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.academic_periods (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,               -- contoh: '20261' (2026/2027 ganjil)
  academic_year text not null,                      -- '2026/2027'
  semester      public.semester_type not null,
  start_date    date not null,
  end_date      date not null,
  krs_open_at   timestamptz not null,
  krs_close_at  timestamptz not null,
  is_active     boolean not null default false,
  created_at    timestamptz not null default now(),
  check (end_date > start_date),
  check (krs_close_at > krs_open_at)
);
create unique index one_active_period on public.academic_periods (is_active) where is_active;

create table public.courses (
  id                    uuid primary key default gen_random_uuid(),
  study_program_id      uuid not null references public.study_programs(id) on delete restrict,
  code                  text not null unique,       -- contoh: 'IF301'
  name                  text not null,
  credits               smallint not null check (credits between 1 and 6),   -- SKS
  recommended_semester  smallint check (recommended_semester between 1 and 8),
  description           text,
  syllabus              jsonb not null default '[]'::jsonb,  -- [{meeting:1, topic:"...", outcome:"..."}] x16
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create trigger trg_courses_updated before update on public.courses
  for each row execute function public.set_updated_at();

-- Penawaran kelas per periode (jadwal, ruang, dosen, bobot nilai)
create table public.course_classes (
  id                 uuid primary key default gen_random_uuid(),
  course_id          uuid not null references public.courses(id) on delete restrict,
  period_id          uuid not null references public.academic_periods(id) on delete restrict,
  lecturer_id        uuid not null references public.profiles(id) on delete restrict,
  class_name         text not null,                 -- 'A', 'B', 'Reguler Sore'
  day                public.day_of_week not null,
  start_time         time not null,
  end_time           time not null,
  room               text not null,
  capacity           smallint not null default 40 check (capacity > 0),
  weight_assignment  numeric(5,2) not null default 30,
  weight_mid         numeric(5,2) not null default 30,
  weight_final       numeric(5,2) not null default 30,
  weight_attendance  numeric(5,2) not null default 10,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  unique (course_id, period_id, class_name),
  check (end_time > start_time),
  check (weight_assignment + weight_mid + weight_final + weight_attendance = 100)
);
create index on public.course_classes (period_id, day);
create index on public.course_classes (lecturer_id);
create trigger trg_classes_updated before update on public.course_classes
  for each row execute function public.set_updated_at();

-- ============================================================
-- 2. KRS & ENROLLMENT
-- ============================================================
create table public.krs (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles(id) on delete cascade,
  period_id     uuid not null references public.academic_periods(id) on delete restrict,
  status        public.krs_status not null default 'draft',
  total_credits smallint not null default 0,
  max_credits   smallint not null default 20,
  submitted_at  timestamptz,
  reviewed_by   uuid references public.profiles(id) on delete set null,
  reviewed_at   timestamptz,
  review_note   text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (student_id, period_id)
);
create index on public.krs (period_id, status);
create trigger trg_krs_updated before update on public.krs
  for each row execute function public.set_updated_at();

create table public.krs_items (
  id          uuid primary key default gen_random_uuid(),
  krs_id      uuid not null references public.krs(id) on delete cascade,
  class_id    uuid not null references public.course_classes(id) on delete restrict,
  created_at  timestamptz not null default now(),
  unique (krs_id, class_id)
);
create index on public.krs_items (class_id);

create table public.enrollments (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles(id) on delete cascade,
  class_id    uuid not null references public.course_classes(id) on delete restrict,
  krs_id      uuid references public.krs(id) on delete set null,
  status      public.enrollment_status not null default 'active',
  enrolled_at timestamptz not null default now(),
  unique (student_id, class_id)
);
create index on public.enrollments (class_id);

-- ============================================================
-- 3. LMS: MATERI, PENGUMUMAN, TUGAS, SUBMISSION
-- ============================================================
create table public.materials (
  id              uuid primary key default gen_random_uuid(),
  class_id        uuid not null references public.course_classes(id) on delete cascade,
  meeting_number  smallint not null check (meeting_number between 1 and 16),
  title           text not null check (char_length(title) between 3 and 200),
  description     text,
  type            public.material_type not null,
  storage_path    text,          -- bucket 'materials'
  external_url    text,          -- video/link
  file_name       text,
  file_size       bigint check (file_size is null or file_size <= 52428800),  -- 50 MB
  mime_type       text,
  sort_order      smallint not null default 0,
  uploaded_by     uuid not null references public.profiles(id) on delete restrict,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  check (storage_path is not null or external_url is not null)
);
create index on public.materials (class_id, meeting_number);
create trigger trg_materials_updated before update on public.materials
  for each row execute function public.set_updated_at();

create table public.announcements (
  id            uuid primary key default gen_random_uuid(),
  class_id      uuid references public.course_classes(id) on delete cascade, -- null = pengumuman kampus
  author_id     uuid not null references public.profiles(id) on delete restrict,
  audience      text not null default 'all' check (audience in ('all', 'mahasiswa', 'dosen')),
  title         text not null check (char_length(title) between 3 and 200),
  body          text not null,
  is_pinned     boolean not null default false,
  published_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index on public.announcements (class_id, published_at desc);
create trigger trg_announcements_updated before update on public.announcements
  for each row execute function public.set_updated_at();

create table public.assignments (
  id                  uuid primary key default gen_random_uuid(),
  class_id            uuid not null references public.course_classes(id) on delete cascade,
  meeting_number      smallint check (meeting_number between 1 and 16),
  title               text not null check (char_length(title) between 3 and 200),
  instructions        text not null,
  due_at              timestamptz not null,
  max_score           numeric(5,2) not null default 100 check (max_score > 0),
  weight              numeric(5,2) not null default 1 check (weight > 0),  -- bobot relatif antar tugas
  allowed_extensions  text[] not null default array['pdf', 'docx', 'zip'],
  max_file_mb         smallint not null default 10 check (max_file_mb between 1 and 50),
  allow_late          boolean not null default true,
  is_published        boolean not null default true,
  created_by          uuid not null references public.profiles(id) on delete restrict,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create index on public.assignments (class_id, due_at);
create trigger trg_assignments_updated before update on public.assignments
  for each row execute function public.set_updated_at();

create table public.submissions (
  id             uuid primary key default gen_random_uuid(),
  assignment_id  uuid not null references public.assignments(id) on delete restrict,
  student_id     uuid not null references public.profiles(id) on delete cascade,
  storage_path   text not null,            -- bucket 'submissions'
  file_name      text not null,
  file_size      bigint not null check (file_size > 0),
  mime_type      text not null,
  note           text check (char_length(note) <= 1000),
  attempt        smallint not null default 1,
  status         public.submission_status not null default 'submitted',
  submitted_at   timestamptz not null default now(),
  score          numeric(5,2),
  feedback       text,
  graded_by      uuid references public.profiles(id) on delete set null,
  graded_at      timestamptz,
  updated_at     timestamptz not null default now(),
  unique (assignment_id, student_id)
);
create index on public.submissions (assignment_id, status);
create index on public.submissions (student_id);

-- ============================================================
-- 4. NILAI
-- ============================================================
create table public.grades (
  id                uuid primary key default gen_random_uuid(),
  enrollment_id     uuid not null unique references public.enrollments(id) on delete cascade,
  assignment_score  numeric(5,2) check (assignment_score between 0 and 100),
  assignment_override boolean not null default false,  -- true = dosen override rata-rata tugas
  mid_score         numeric(5,2) check (mid_score between 0 and 100),      -- UTS
  final_score       numeric(5,2) check (final_score between 0 and 100),    -- UAS
  attendance_score  numeric(5,2) check (attendance_score between 0 and 100),
  total_score       numeric(5,2),
  letter            text check (letter in ('A','AB','B','BC','C','D','E')),
  grade_point       numeric(3,2) check (grade_point between 0 and 4),
  is_finalized      boolean not null default false,
  finalized_at      timestamptz,
  updated_by        uuid references public.profiles(id) on delete set null,
  updated_at        timestamptz not null default now()
);

-- ============================================================
-- 5. ABSENSI
-- ============================================================
create table public.attendance_sessions (
  id              uuid primary key default gen_random_uuid(),
  class_id        uuid not null references public.course_classes(id) on delete cascade,
  meeting_number  smallint not null check (meeting_number between 1 and 16),
  topic           text,
  token           text not null check (token ~ '^[A-HJ-NP-Z2-9]{6}$'),
  opened_by       uuid not null references public.profiles(id) on delete restrict,
  opened_at       timestamptz not null default now(),
  expires_at      timestamptz not null,
  closed_at       timestamptz,
  created_at      timestamptz not null default now(),
  unique (class_id, meeting_number),
  check (expires_at > opened_at)
);
create index on public.attendance_sessions (token) where closed_at is null;

create table public.attendance_records (
  id             uuid primary key default gen_random_uuid(),
  session_id     uuid not null references public.attendance_sessions(id) on delete cascade,
  student_id     uuid not null references public.profiles(id) on delete cascade,
  status         public.attendance_status not null,
  method         public.attendance_method not null,
  checked_in_at  timestamptz,
  note           text,
  updated_by     uuid references public.profiles(id) on delete set null,
  updated_at     timestamptz not null default now(),
  unique (session_id, student_id)
);
create index on public.attendance_records (student_id);

create table public.attendance_attempts (   -- untuk rate limit check-in gagal
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  success     boolean not null,
  created_at  timestamptz not null default now()
);
create index on public.attendance_attempts (user_id, created_at desc);

-- ============================================================
-- 6. NOTIFIKASI & AUDIT
-- ============================================================
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  type        text not null,   -- 'krs_submitted','krs_reviewed','assignment_new','assignment_graded','announcement','grade_final','attendance_open'
  title       text not null,
  body        text,
  link        text,
  read_at     timestamptz,
  created_at  timestamptz not null default now()
);
create index on public.notifications (user_id, read_at, created_at desc);

create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles(id) on delete set null,
  action      text not null,         -- 'grade.finalize', 'krs.approve', ...
  entity      text not null,
  entity_id   uuid,
  payload     jsonb,
  created_at  timestamptz not null default now()
);
```

### 6.3 Fungsi Helper RBAC (dipakai RLS)
```sql
create or replace function public.get_my_role()
returns public.user_role language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = (select auth.uid())), false)
$$;

create or replace function public.is_class_lecturer(p_class_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.course_classes
                 where id = p_class_id and lecturer_id = (select auth.uid()))
$$;

create or replace function public.is_enrolled(p_class_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrollments
                 where class_id = p_class_id and student_id = (select auth.uid())
                   and status <> 'dropped')
$$;

create or replace function public.is_advisor_of(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles
                 where id = p_student_id and advisor_id = (select auth.uid()))
$$;

revoke execute on function public.get_my_role, public.is_admin, public.is_class_lecturer,
  public.is_enrolled, public.is_advisor_of from anon;
```

### 6.4 Trigger & Fungsi Bisnis
```sql
-- 6.4.1 Buat profile saat user auth dibuat (metadata diisi Admin API)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, role, nim, nidn, study_program_id, advisor_id, entry_year)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'mahasiswa'),
    new.raw_user_meta_data->>'nim',
    new.raw_user_meta_data->>'nidn',
    nullif(new.raw_user_meta_data->>'study_program_id', '')::uuid,
    nullif(new.raw_user_meta_data->>'advisor_id', '')::uuid,
    nullif(new.raw_user_meta_data->>'entry_year', '')::smallint
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6.4.2 Cegah non-admin mengubah field sensitif profilnya
-- (SENGAJA bukan security definer agar current_user = role pemanggil; service_role/postgres di-bypass)
create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') then return new; end if;
  if not public.is_admin() and (
       new.role is distinct from old.role or new.nim is distinct from old.nim
    or new.nidn is distinct from old.nidn or new.advisor_id is distinct from old.advisor_id
    or new.study_program_id is distinct from old.study_program_id or new.email is distinct from old.email) then
    raise exception 'Field ini hanya dapat diubah oleh Admin Akademik' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_protect_profile before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 6.4.2b Dosen hanya boleh mengubah kolom bobot nilai pada kelas yang diampu
create or replace function public.protect_class_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') or public.is_admin() then return new; end if;
  if (new.course_id, new.period_id, new.lecturer_id, new.class_name, new.day, new.start_time,
      new.end_time, new.room, new.capacity)
     is distinct from
     (old.course_id, old.period_id, old.lecturer_id, old.class_name, old.day, old.start_time,
      old.end_time, old.room, old.capacity) then
    raise exception 'Dosen hanya dapat mengubah bobot komponen nilai' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_protect_class before update on public.course_classes
  for each row execute function public.protect_class_fields();

-- 6.4.3 Konversi nilai huruf (SESUAIKAN dengan Peraturan Akademik Unisvet)
create or replace function public.grade_letter(p_score numeric, out letter text, out point numeric)
language sql immutable set search_path = '' as $$
  select case
    when p_score is null then null
    when p_score >= 85 then 'A'  when p_score >= 75 then 'AB'
    when p_score >= 65 then 'B'  when p_score >= 60 then 'BC'
    when p_score >= 55 then 'C'  when p_score >= 40 then 'D' else 'E' end,
  case
    when p_score is null then null
    when p_score >= 85 then 4.00 when p_score >= 75 then 3.50
    when p_score >= 65 then 3.00 when p_score >= 60 then 2.50
    when p_score >= 55 then 2.00 when p_score >= 40 then 1.00 else 0.00 end
$$;

-- 6.4.4 Hitung nilai akhir otomatis
create or replace function public.compute_grade()
returns trigger language plpgsql security definer set search_path = '' as $$
declare c public.course_classes;
begin
  if old is not null and old.is_finalized and not public.is_admin() then
    raise exception 'Nilai sudah difinalisasi' using errcode = '42501';
  end if;
  select cc.* into c from public.course_classes cc
    join public.enrollments e on e.class_id = cc.id where e.id = new.enrollment_id;
  if new.mid_score is not null and new.final_score is not null then
    new.total_score := round((coalesce(new.assignment_score, 0) * c.weight_assignment
                            + new.mid_score * c.weight_mid
                            + new.final_score * c.weight_final
                            + coalesce(new.attendance_score, 0) * c.weight_attendance) / 100, 2);
    select g.letter, g.point into new.letter, new.grade_point from public.grade_letter(new.total_score) g;
  else
    new.total_score := null; new.letter := null; new.grade_point := null;
  end if;
  if new.is_finalized and (old is null or not old.is_finalized) then
    new.finalized_at := now();
  end if;
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end $$;
create trigger trg_compute_grade before insert or update on public.grades
  for each row execute function public.compute_grade();

-- 6.4.5 Status submission & proteksi field nilai
create or replace function public.handle_submission()
returns trigger language plpgsql security definer set search_path = '' as $$
declare a public.assignments;
begin
  select * into a from public.assignments where id = new.assignment_id;
  if public.get_my_role() = 'mahasiswa' then
    if tg_op = 'UPDATE' and old.status = 'graded' then
      raise exception 'Tugas sudah dinilai, tidak dapat diubah' using errcode = '42501';
    end if;
    if now() > a.due_at and not a.allow_late then
      raise exception 'Batas waktu pengumpulan telah lewat' using errcode = 'P0001';
    end if;
    new.score := null; new.feedback := null; new.graded_by := null; new.graded_at := null;
    new.submitted_at := now();
    new.status := case when now() > a.due_at then 'late' else 'submitted' end;
    if tg_op = 'UPDATE' then new.attempt := old.attempt + 1; end if;
  elsif new.score is not null and (tg_op = 'INSERT' or new.score is distinct from old.score) then
    if new.score < 0 or new.score > a.max_score then
      raise exception 'Skor harus 0 – %', a.max_score using errcode = '22003';
    end if;
    new.status := 'graded'; new.graded_by := (select auth.uid()); new.graded_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger trg_submission before insert or update on public.submissions
  for each row execute function public.handle_submission();

-- 6.4.6 Rata-rata tugas → grades.assignment_score (bila tidak di-override)
create or replace function public.recompute_assignment_score()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_class uuid; v_avg numeric;
begin
  select class_id into v_class from public.assignments where id = new.assignment_id;
  select round(sum(coalesce(s.score, 0) / a.max_score * 100 * a.weight) / nullif(sum(a.weight), 0), 2)
    into v_avg
  from public.assignments a
  left join public.submissions s on s.assignment_id = a.id and s.student_id = new.student_id
  where a.class_id = v_class and a.is_published and (a.due_at < now() or s.status = 'graded');
  update public.grades g set assignment_score = v_avg
  from public.enrollments e
  where g.enrollment_id = e.id and e.class_id = v_class and e.student_id = new.student_id
    and not g.assignment_override and not g.is_finalized;
  return null;
end $$;
create trigger trg_recompute_assignment after update of score on public.submissions
  for each row execute function public.recompute_assignment_score();
```

### 6.5 RPC (dipanggil dari Server Action via `supabase.rpc`)
> **Urutan migration:** view pada §6.6 harus dibuat **sebelum** `get_max_credits` (fungsi `language sql` divalidasi saat dibuat). Pisahkan menjadi file migration berurutan: `..._schema.sql` → `..._helpers.sql` → `..._triggers.sql` → `..._views.sql` → `..._rpc.sql` → `..._rls.sql` → `..._storage.sql`.

```sql
-- 6.5.1 Batas SKS berdasar IPS terakhir
create or replace function public.get_max_credits(p_student_id uuid)
returns smallint language sql stable security definer set search_path = '' as $$
  select case
    when ips is null then 20 when ips >= 3.00 then 24
    when ips >= 2.50 then 21 when ips >= 2.00 then 18 else 15 end::smallint
  from (select (select v.ips from public.v_student_semester_gpa v
                where v.student_id = p_student_id order by v.period_code desc limit 1) as ips) t
$$;

-- 6.5.2 Validasi KRS → array pesan error (kosong = valid)
create or replace function public.validate_krs(p_krs_id uuid)
returns text[] language plpgsql stable security definer set search_path = '' as $$
declare errs text[] := '{}'; k public.krs; v_total int; r record;
begin
  select * into k from public.krs where id = p_krs_id;
  if k.student_id <> (select auth.uid()) and not public.is_admin() then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  select coalesce(sum(c.credits), 0) into v_total
    from public.krs_items i join public.course_classes cc on cc.id = i.class_id
    join public.courses c on c.id = cc.course_id where i.krs_id = p_krs_id;
  if v_total = 0 then errs := errs || 'KRS masih kosong'; end if;
  if v_total > k.max_credits then
    errs := errs || format('Total SKS %s melebihi batas %s', v_total, k.max_credits);
  end if;
  for r in
    select c1.name a_name, c2.name b_name, cc1.day, cc1.course_id = cc2.course_id same_course
    from public.krs_items i1 join public.course_classes cc1 on cc1.id = i1.class_id
    join public.courses c1 on c1.id = cc1.course_id
    join public.krs_items i2 on i2.krs_id = i1.krs_id and i2.class_id > i1.class_id
    join public.course_classes cc2 on cc2.id = i2.class_id
    join public.courses c2 on c2.id = cc2.course_id
    where i1.krs_id = p_krs_id
      and (cc1.course_id = cc2.course_id
           or (cc1.day = cc2.day and cc1.start_time < cc2.end_time and cc2.start_time < cc1.end_time))
  loop
    errs := errs || case when r.same_course then format('%s diambil lebih dari satu kelas', r.a_name)
                         else format('Bentrok jadwal %s: %s dan %s', r.day, r.a_name, r.b_name) end;
  end loop;
  for r in
    select c.name from public.krs_items i join public.course_classes cc on cc.id = i.class_id
    join public.courses c on c.id = cc.course_id
    where i.krs_id = p_krs_id
      and (select count(*) from public.enrollments e where e.class_id = cc.id and e.status = 'active') >= cc.capacity
  loop
    errs := errs || format('Kuota kelas %s penuh', r.name);
  end loop;
  return errs;
end $$;

-- 6.5.3 Ajukan KRS
create or replace function public.submit_krs(p_krs_id uuid)
returns public.krs language plpgsql security definer set search_path = '' as $$
declare k public.krs; p public.academic_periods; errs text[]; v_advisor uuid;
begin
  select * into k from public.krs where id = p_krs_id and student_id = (select auth.uid()) for update;
  if not found then raise exception 'KRS tidak ditemukan' using errcode = 'P0002'; end if;
  if k.status not in ('draft', 'rejected') then raise exception 'KRS sudah diajukan'; end if;
  select * into p from public.academic_periods where id = k.period_id;
  if now() not between p.krs_open_at and p.krs_close_at then raise exception 'Masa KRS ditutup'; end if;
  errs := public.validate_krs(p_krs_id);
  if array_length(errs, 1) > 0 then raise exception '%', array_to_string(errs, '; ') using errcode = 'P0001'; end if;
  update public.krs set status = 'submitted', submitted_at = now(), review_note = null,
    total_credits = (select coalesce(sum(c.credits),0) from public.krs_items i
      join public.course_classes cc on cc.id = i.class_id join public.courses c on c.id = cc.course_id
      where i.krs_id = p_krs_id)
  where id = p_krs_id returning * into k;
  select advisor_id into v_advisor from public.profiles where id = k.student_id;
  if v_advisor is not null then
    insert into public.notifications (user_id, type, title, link)
    values (v_advisor, 'krs_submitted', 'Pengajuan KRS baru menunggu persetujuan', '/dosen/perwalian/' || k.id);
  end if;
  return k;
end $$;

-- 6.5.4 Review KRS oleh Dosen Wali
create or replace function public.review_krs(p_krs_id uuid, p_approve boolean, p_note text default null)
returns public.krs language plpgsql security definer set search_path = '' as $$
declare k public.krs;
begin
  select * into k from public.krs where id = p_krs_id for update;
  if not found or not (public.is_advisor_of(k.student_id) or public.is_admin()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if k.status <> 'submitted' then raise exception 'KRS tidak dalam status diajukan'; end if;
  if not p_approve and coalesce(char_length(trim(p_note)), 0) < 10 then
    raise exception 'Catatan penolakan minimal 10 karakter';
  end if;
  update public.krs set status = case when p_approve then 'approved' else 'rejected' end::public.krs_status,
    reviewed_by = (select auth.uid()), reviewed_at = now(), review_note = p_note
  where id = p_krs_id returning * into k;
  if p_approve then
    insert into public.enrollments (student_id, class_id, krs_id)
      select k.student_id, i.class_id, k.id from public.krs_items i where i.krs_id = k.id
      on conflict (student_id, class_id) do update set status = 'active';
    insert into public.grades (enrollment_id)
      select e.id from public.enrollments e where e.krs_id = k.id
      on conflict (enrollment_id) do nothing;
  end if;
  insert into public.notifications (user_id, type, title, body, link)
  values (k.student_id, 'krs_reviewed',
          case when p_approve then 'KRS Anda disetujui' else 'KRS Anda ditolak' end,
          p_note, '/mahasiswa/krs');
  insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
  values ((select auth.uid()), case when p_approve then 'krs.approve' else 'krs.reject' end, 'krs', k.id,
          jsonb_build_object('note', p_note));
  return k;
end $$;

-- 6.5.5 Buka sesi absensi (token 6 karakter tanpa 0/O/1/I)
create or replace function public.open_attendance_session(
  p_class_id uuid, p_meeting smallint, p_minutes int default 10, p_topic text default null)
returns public.attendance_sessions language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions; v_token text; chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if not public.is_class_lecturer(p_class_id) then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  if p_minutes not between 1 and 120 then raise exception 'Durasi tidak valid'; end if;
  select string_agg(substr(chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1), '')
    into v_token from generate_series(1, 6);
  insert into public.attendance_sessions (class_id, meeting_number, topic, token, opened_by, expires_at)
  values (p_class_id, p_meeting, p_topic, v_token, (select auth.uid()), now() + make_interval(mins => p_minutes))
  on conflict (class_id, meeting_number) do update
    set token = excluded.token, expires_at = excluded.expires_at, closed_at = null, topic = excluded.topic
  returning * into s;
  insert into public.notifications (user_id, type, title, link)
    select e.student_id, 'attendance_open', 'Absensi pertemuan ' || p_meeting || ' dibuka', '/mahasiswa/absensi/check-in'
    from public.enrollments e where e.class_id = p_class_id and e.status = 'active';
  return s;
end $$;

-- 6.5.6 Check-in mahasiswa
-- Mengembalikan jsonb {ok, code, message} alih-alih RAISE, agar catatan percobaan gagal
-- (rate limit) tidak ikut ter-rollback. Kode: OK | INVALID | EXPIRED | NOT_ENROLLED | ALREADY | RATE_LIMITED | FORBIDDEN
create or replace function public.check_in_attendance(p_token text, p_method public.attendance_method default 'token')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions; v_rec_id uuid; v_uid uuid := (select auth.uid()); v_fail text;
begin
  if public.get_my_role() is distinct from 'mahasiswa' or p_method not in ('token', 'qr') then
    return jsonb_build_object('ok', false, 'code', 'FORBIDDEN', 'message', 'Akses ditolak');
  end if;
  if (select count(*) from public.attendance_attempts
      where user_id = v_uid and not success and created_at > now() - interval '5 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'code', 'RATE_LIMITED',
                              'message', 'Terlalu banyak percobaan. Coba lagi dalam 5 menit.');
  end if;
  select * into s from public.attendance_sessions
    where token = upper(trim(p_token)) and closed_at is null order by opened_at desc limit 1;
  if not found then v_fail := 'INVALID';
  elsif now() > s.expires_at then v_fail := 'EXPIRED';
  elsif not public.is_enrolled(s.class_id) then v_fail := 'NOT_ENROLLED';
  end if;
  if v_fail is null then
    insert into public.attendance_records (session_id, student_id, status, method, checked_in_at)
    values (s.id, v_uid, 'hadir', p_method, now())
    on conflict (session_id, student_id) do nothing returning id into v_rec_id;
    if v_rec_id is null then v_fail := 'ALREADY'; end if;
  end if;
  insert into public.attendance_attempts (user_id, success) values (v_uid, v_fail is null);
  return case v_fail
    when 'INVALID'      then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Kode tidak valid')
    when 'EXPIRED'      then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Sesi sudah berakhir')
    when 'NOT_ENROLLED' then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Anda tidak terdaftar di kelas ini')
    when 'ALREADY'      then jsonb_build_object('ok', false, 'code', v_fail, 'message', 'Anda sudah tercatat hadir')
    else jsonb_build_object('ok', true, 'code', 'OK', 'record_id', v_rec_id, 'class_id', s.class_id,
                            'meeting_number', s.meeting_number, 'message', 'Kehadiran tercatat')
  end;
end $$;

-- 6.5.7 Tutup sesi → sisa peserta = alpha, update attendance_score
create or replace function public.close_attendance_session(p_session_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions;
begin
  select * into s from public.attendance_sessions where id = p_session_id;
  if not public.is_class_lecturer(s.class_id) then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  update public.attendance_sessions set closed_at = now() where id = p_session_id and closed_at is null;
  insert into public.attendance_records (session_id, student_id, status, method, updated_by)
    select s.id, e.student_id, 'alpha', 'auto', (select auth.uid())
    from public.enrollments e where e.class_id = s.class_id and e.status = 'active'
  on conflict (session_id, student_id) do nothing;
  update public.grades g set attendance_score = sub.pct
  from (select e.id enrollment_id,
               round(100.0 * count(*) filter (where ar.status in ('hadir','izin','sakit')) / nullif(count(ar.id),0), 2) pct
        from public.enrollments e
        join public.attendance_sessions ss on ss.class_id = e.class_id
        left join public.attendance_records ar on ar.session_id = ss.id and ar.student_id = e.student_id
        where e.class_id = s.class_id group by e.id) sub
  where g.enrollment_id = sub.enrollment_id and not g.is_finalized;
end $$;

revoke execute on all functions in schema public from anon;
```

> **Catatan:** sesi yang kedaluwarsa tanpa ditutup manual ditutup oleh `pg_cron` setiap menit: `select cron.schedule('close-expired-attendance', '* * * * *', $$ ... $$)` dengan versi fungsi internal yang tidak mengecek `is_class_lecturer` (dipanggil sebagai `postgres`).

### 6.6 View Akademik (IPS & IPK)
```sql
create view public.v_student_semester_gpa with (security_invoker = true) as
select e.student_id, ap.id period_id, ap.code period_code, ap.academic_year, ap.semester,
       sum(c.credits)::int as credits,
       round(sum(g.grade_point * c.credits) / nullif(sum(c.credits), 0), 2) as ips
from public.grades g
join public.enrollments e on e.id = g.enrollment_id
join public.course_classes cc on cc.id = e.class_id
join public.courses c on c.id = cc.course_id
join public.academic_periods ap on ap.id = cc.period_id
where g.is_finalized
group by e.student_id, ap.id, ap.code, ap.academic_year, ap.semester;

create view public.v_student_cumulative_gpa with (security_invoker = true) as
with best as (  -- ambil nilai terbaik bila mata kuliah diulang
  select distinct on (e.student_id, cc.course_id) e.student_id, c.credits, g.grade_point
  from public.grades g join public.enrollments e on e.id = g.enrollment_id
  join public.course_classes cc on cc.id = e.class_id join public.courses c on c.id = cc.course_id
  where g.is_finalized order by e.student_id, cc.course_id, g.grade_point desc)
select student_id,
       sum(credits) filter (where grade_point >= 1)::int as credits_passed,
       round(sum(grade_point * credits) / nullif(sum(credits), 0), 2) as ipk
from best group by student_id;
```

### 6.7 Row Level Security (RLS) Policies
```sql
-- Aktifkan RLS di SEMUA tabel
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- MASTER DATA: baca untuk semua user login, tulis hanya admin
create policy "read_auth" on public.faculties        for select to authenticated using (true);
create policy "read_auth" on public.study_programs   for select to authenticated using (true);
create policy "read_auth" on public.academic_periods for select to authenticated using (true);
create policy "read_auth" on public.courses          for select to authenticated using (true);
create policy "read_auth" on public.course_classes   for select to authenticated using (true);
create policy "admin_all" on public.faculties        for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_all" on public.study_programs   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_all" on public.academic_periods for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_all" on public.courses          for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_all" on public.course_classes   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "lecturer_update_weights" on public.course_classes for update to authenticated
  using (lecturer_id = (select auth.uid())) with check (lecturer_id = (select auth.uid()));
  -- kolom selain weight_* dibatasi via column privilege / trigger protect_class_fields

-- PROFILES
create policy "self_read" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "lecturer_read_students" on public.profiles for select to authenticated using (
  advisor_id = (select auth.uid())
  or exists (select 1 from public.enrollments e join public.course_classes cc on cc.id = e.class_id
             where e.student_id = profiles.id and cc.lecturer_id = (select auth.uid())));
create policy "read_lecturers" on public.profiles for select to authenticated using (role = 'dosen');
create policy "self_update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "admin_all" on public.profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- KRS
create policy "student_own" on public.krs for select to authenticated using (student_id = (select auth.uid()));
create policy "student_create" on public.krs for insert to authenticated
  with check (student_id = (select auth.uid()) and status = 'draft');
create policy "advisor_read" on public.krs for select to authenticated using (public.is_advisor_of(student_id));
create policy "admin_read" on public.krs for select to authenticated using (public.is_admin());
-- update status hanya via RPC submit_krs / review_krs (security definer) → tidak ada policy update untuk client

create policy "items_read" on public.krs_items for select to authenticated using (
  exists (select 1 from public.krs k where k.id = krs_id
          and (k.student_id = (select auth.uid()) or public.is_advisor_of(k.student_id) or public.is_admin())));
create policy "items_write_draft" on public.krs_items for insert to authenticated with check (
  exists (select 1 from public.krs k join public.academic_periods p on p.id = k.period_id
          where k.id = krs_id and k.student_id = (select auth.uid())
            and k.status in ('draft','rejected') and now() between p.krs_open_at and p.krs_close_at));
create policy "items_delete_draft" on public.krs_items for delete to authenticated using (
  exists (select 1 from public.krs k where k.id = krs_id and k.student_id = (select auth.uid())
          and k.status in ('draft','rejected')));

-- ENROLLMENTS (insert hanya via review_krs)
create policy "read" on public.enrollments for select to authenticated using (
  student_id = (select auth.uid()) or public.is_class_lecturer(class_id) or public.is_admin());

-- MATERIALS
create policy "read" on public.materials for select to authenticated using (
  public.is_enrolled(class_id) or public.is_class_lecturer(class_id) or public.is_admin());
create policy "lecturer_write" on public.materials for all to authenticated
  using (public.is_class_lecturer(class_id))
  with check (public.is_class_lecturer(class_id) and uploaded_by = (select auth.uid()));

-- ANNOUNCEMENTS
create policy "read" on public.announcements for select to authenticated using (
  (class_id is null and (audience = 'all' or audience = public.get_my_role()::text))
  or public.is_enrolled(class_id) or public.is_class_lecturer(class_id) or public.is_admin());
create policy "lecturer_write" on public.announcements for all to authenticated
  using (class_id is not null and public.is_class_lecturer(class_id))
  with check (class_id is not null and public.is_class_lecturer(class_id) and author_id = (select auth.uid()));
create policy "admin_write" on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ASSIGNMENTS
create policy "student_read" on public.assignments for select to authenticated
  using (is_published and public.is_enrolled(class_id));
create policy "lecturer_all" on public.assignments for all to authenticated
  using (public.is_class_lecturer(class_id)) with check (public.is_class_lecturer(class_id));

-- SUBMISSIONS
create policy "student_own_read" on public.submissions for select to authenticated using (student_id = (select auth.uid()));
create policy "student_insert" on public.submissions for insert to authenticated with check (
  student_id = (select auth.uid())
  and exists (select 1 from public.assignments a where a.id = assignment_id and a.is_published and public.is_enrolled(a.class_id)));
create policy "student_update" on public.submissions for update to authenticated
  using (student_id = (select auth.uid()) and status <> 'graded')
  with check (student_id = (select auth.uid()));
create policy "lecturer_read" on public.submissions for select to authenticated using (
  exists (select 1 from public.assignments a where a.id = assignment_id and public.is_class_lecturer(a.class_id)));
create policy "lecturer_grade" on public.submissions for update to authenticated using (
  exists (select 1 from public.assignments a where a.id = assignment_id and public.is_class_lecturer(a.class_id)));

-- GRADES
create policy "student_read_own" on public.grades for select to authenticated using (
  exists (select 1 from public.enrollments e where e.id = enrollment_id and e.student_id = (select auth.uid())));
create policy "lecturer_rw" on public.grades for all to authenticated
  using (exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_class_lecturer(e.class_id)))
  with check (exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_class_lecturer(e.class_id)));
create policy "advisor_read" on public.grades for select to authenticated using (
  exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_advisor_of(e.student_id)));
create policy "admin_all" on public.grades for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ATTENDANCE (mahasiswa TIDAK bisa membaca token: tidak ada policy select sesi untuk mahasiswa)
create policy "lecturer_all" on public.attendance_sessions for all to authenticated
  using (public.is_class_lecturer(class_id)) with check (public.is_class_lecturer(class_id));
create policy "admin_read" on public.attendance_sessions for select to authenticated using (public.is_admin());

create policy "student_read_own" on public.attendance_records for select to authenticated using (student_id = (select auth.uid()));
create policy "lecturer_rw" on public.attendance_records for all to authenticated
  using (exists (select 1 from public.attendance_sessions s where s.id = session_id and public.is_class_lecturer(s.class_id)))
  with check (exists (select 1 from public.attendance_sessions s where s.id = session_id and public.is_class_lecturer(s.class_id)));
-- Info sesi untuk mahasiswa (tanpa token) disediakan via view v_my_attendance_sessions (security definer function)

-- NOTIFICATIONS
create policy "own" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "own_mark_read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- AUDIT LOGS: hanya admin baca; insert hanya dari fungsi security definer
create policy "admin_read" on public.audit_logs for select to authenticated using (public.is_admin());
-- attendance_attempts: tanpa policy (hanya diakses fungsi security definer)
```

### 6.8 Supabase Storage
| Bucket | Public | Batas ukuran | MIME diizinkan | Path |
|---|---|---|---|---|
| `avatars` | Ya | 2 MB | image/png, image/jpeg, image/webp | `{user_id}/avatar.{ext}` |
| `materials` | Tidak | 50 MB | pdf, ppt, pptx, doc, docx | `{class_id}/{meeting}/{uuid}-{filename}` |
| `submissions` | Tidak | 50 MB (per tugas dibatasi `max_file_mb`) | pdf, docx, zip (+ sesuai `allowed_extensions`) | `{assignment_id}/{student_id}/{timestamp}-{filename}` |

```sql
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('avatars', 'avatars', true, 2097152, array['image/png','image/jpeg','image/webp']),
 ('materials', 'materials', false, 52428800, array['application/pdf','application/vnd.ms-powerpoint',
   'application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword',
   'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
 ('submissions', 'submissions', false, 52428800, array['application/pdf',
   'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
   'application/zip','application/x-zip-compressed']);

-- avatars
create policy "avatar_own_write" on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- materials
create policy "materials_read" on storage.objects for select to authenticated using (
  bucket_id = 'materials' and (public.is_enrolled(((storage.foldername(name))[1])::uuid)
                               or public.is_class_lecturer(((storage.foldername(name))[1])::uuid)));
create policy "materials_write" on storage.objects for all to authenticated
  using (bucket_id = 'materials' and public.is_class_lecturer(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'materials' and public.is_class_lecturer(((storage.foldername(name))[1])::uuid));

-- submissions
create policy "subm_student_rw" on storage.objects for all to authenticated
  using (bucket_id = 'submissions' and (storage.foldername(name))[2] = (select auth.uid())::text)
  with check (bucket_id = 'submissions' and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (select 1 from public.assignments a
                where a.id = ((storage.foldername(name))[1])::uuid and a.is_published and public.is_enrolled(a.class_id)));
create policy "subm_lecturer_read" on storage.objects for select to authenticated using (
  bucket_id = 'submissions' and exists (select 1 from public.assignments a
    where a.id = ((storage.foldername(name))[1])::uuid and public.is_class_lecturer(a.class_id)));
```

### 6.9 Realtime
Aktifkan publication `supabase_realtime` untuk: `notifications`, `attendance_records`, `krs` (status). RLS berlaku pada event realtime.

### 6.10 Seed Data (`supabase/seed.sql`)
Seed **data nyata di database** (bukan mock di UI): 1 fakultas, 2 prodi, 1 periode aktif dengan masa KRS terbuka, 12 mata kuliah + silabus, 10 kelas, 3 akun demo (`mahasiswa.demo@unisvet.ac.id`, `dosen.demo@unisvet.ac.id`, `admin.demo@unisvet.ac.id`), 20 mahasiswa, 4 dosen, riwayat 4 semester nilai final untuk grafik IPK.

---

## 7. Kebutuhan Non-Fungsional

| Kategori | Requirement |
|---|---|
| Performa | LCP < 2,5 s, INP < 200 ms, CLS < 0,1. Server Components untuk data awal; streaming dengan `<Suspense>` + skeleton. Bundle JS per route < 200 KB gzip. |
| Keamanan | RLS di semua tabel; validasi Zod di setiap Server Action; service role key hanya di server; signed URL untuk file privat; header keamanan (CSP, HSTS, X-Frame-Options); rate limit login & check-in. |
| Aksesibilitas | WCAG 2.2 AA: kontras ≥ 4,5:1, navigasi keyboard penuh, focus ring jelas, `prefers-reduced-motion` dihormati, label ARIA pada ikon-only button. |
| Responsif | Mobile-first: 360 px – 1920 px. Dock navigation di < 768 px. |
| Lokalisasi | Bahasa Indonesia default; zona waktu `Asia/Jakarta` (WIB); format tanggal `25 Des 2026, 08.00`. Struktur siap i18n (EN). |
| Ketersediaan | 99,5% uptime (Vercel + Supabase Pro); backup harian PITR. |
| Observabilitas | Error tracking (Sentry), audit log untuk aksi kritis (approve KRS, finalisasi nilai, ubah absensi). |
| Privasi | Data pribadi mahasiswa (NIM, nilai) hanya terlihat oleh pemilik, dosen pengampu/wali, dan admin. Patuh UU PDP No. 27/2022. |
| Browser | 2 versi terakhir Chrome, Edge, Safari (iOS ≥ 16), Firefox. |

---

## 8. Asumsi, Risiko & Pertanyaan Terbuka

| # | Item | Mitigasi / Keputusan |
|---|---|---|
| 1 | Skala nilai huruf & batas SKS Unisvet belum dikonfirmasi | Dibuat konfigurable di `grade_letter()` & `get_max_credits()`; konfirmasi ke BAAK. |
| 2 | Logo resmi & hak penggunaan brand | ✅ **Izin diperoleh (25 Des 2026).** Gunakan file asli dari kampus (SVG/PNG resolusi tinggi) di `public/brand/`; jangan digambar ulang. |
| 3 | Integrasi SSO kampus (jika ada) | Di luar v1; arsitektur Supabase Auth mendukung SAML/OIDC nanti. |
| 4 | Titip absen via berbagi token | Durasi token pendek (default 10 menit), regenerasi token, opsi rotasi QR tiap 30 detik (v1.1), log IP/UA. |
| 5 | Kuota kelas race condition saat KRS massal | Validasi kuota ulang di `review_krs` dalam transaksi (`for update`). |
| 6 | Nama "Sevima" adalah merek pihak ketiga | Pastikan izin; default nama tampilan **Ivet Academic**, dapat diubah via `NEXT_PUBLIC_APP_NAME`. |

---

## 9. Glosarium
- **KRS** — Kartu Rencana Studi; daftar mata kuliah yang direncanakan diambil pada satu semester.
- **KHS** — Kartu Hasil Studi; nilai per semester.
- **SKS** — Satuan Kredit Semester.
- **IPS / IPK** — Indeks Prestasi Semester / Kumulatif.
- **Dosen Wali** — Dosen Pembimbing Akademik yang menyetujui KRS.
- **BAAK** — Biro Administrasi Akademik dan Kemahasiswaan.
- **Pertemuan** — sesi tatap muka; 16 per semester (termasuk UTS di pertemuan 8 & UAS di pertemuan 16).
