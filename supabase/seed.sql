-- =====================================================================
-- Nexora Academic — Seed data DEMO (lokal / staging saja, JANGAN di produksi)
-- Nexora Institute of Technology · FKIP · S1 Pendidikan Informatika
--
-- Nama orang di file ini FIKTIF, kecuali 3 akun tambahan atas permintaan pemilik proyek (lihat di bawah).
-- Password semua akun demo (lokal): Nexora2026!
--   mahasiswa.demo@nexora.ac.id   — Muhammad Nurrahman Juliansyah, semester 5 (data lengkap)
--   mahasiswa2.demo@nexora.ac.id  — Bima Satria Wibowo, semester 3 (belum mengisi KRS)
--   dosen.demo@nexora.ac.id       — Dr. Arif Wicaksono, M.Kom. (dosen wali, 4 kelas)
--   admin.demo@nexora.ac.id       — Admin BAAK
-- Akun tambahan (mahasiswa smt 5, belum mengisi KRS, kata sandi lokal: Nexora2026):
--   abdulhafidz0987@nexora.ac.id, muchammad.nur02@nexora.ac.id, galuhtirtakencana1203@nexora.ac.id
-- Tanggal tugas & masa KRS dibuat RELATIF terhadap waktu seed dijalankan.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Helper sementara (dihapus di akhir file)
-- ---------------------------------------------------------------------
create function public._seed_user(p_id uuid, p_email text, p_meta jsonb)
returns void language plpgsql as $$
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
          extensions.crypt('Nexora2026!', extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, p_meta, now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text,
          jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
          'email', now(), now(), now());
end $$;

-- Skor deterministik: base ± spread/2 berdasarkan hash key
create function public._seed_score(p_key text, p_base numeric, p_spread numeric default 16)
returns numeric language sql immutable as $$
  select greatest(0, least(100, round(p_base + ((abs(hashtext(p_key)) % 1000) / 1000.0 - 0.5) * p_spread)))
$$;

-- Silabus 16 pertemuan: 14 topik → 1–7, UTS(8), 9–15, UAS(16); 7 topik → tiap topik 2 pertemuan
create function public._seed_syllabus(p_topics text[])
returns jsonb language plpgsql immutable as $$
declare t text[] := '{}'; r jsonb := '[]'; i int; m int := 0; x text;
begin
  if array_length(p_topics, 1) = 7 then
    foreach x in array p_topics loop
      t := t || (x || ' — konsep dasar') || (x || ' — latihan & studi kasus');
    end loop;
  else
    t := p_topics;
  end if;
  for i in 1..16 loop
    if i = 8 then
      r := r || jsonb_build_object('meeting', i, 'topic', 'Ujian Tengah Semester (UTS)');
    elsif i = 16 then
      r := r || jsonb_build_object('meeting', i, 'topic', 'Ujian Akhir Semester (UAS)');
    else
      m := m + 1;
      r := r || jsonb_build_object('meeting', i, 'topic', t[m]);
    end if;
  end loop;
  return r;
end $$;

-- ---------------------------------------------------------------------
-- 1. Fakultas, Prodi, Periode
-- ---------------------------------------------------------------------
insert into public.faculties (id, code, name) values
  ('f0000000-0000-4000-8000-000000000001', 'FKIP', 'Fakultas Keguruan dan Ilmu Pendidikan');

insert into public.study_programs (id, faculty_id, code, name, degree, total_credits) values
  ('a0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001', 'PIF', 'Pendidikan Informatika', 'S1', 144),
  ('a0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001', 'PBI', 'Pendidikan Bahasa Inggris', 'S1', 144);

insert into public.academic_periods (code, academic_year, semester, name, start_date, end_date, krs_open_at, krs_close_at, is_active) values
  ('20241', '2024/2025', 'ganjil', 'Semester Ganjil 2024/2025', '2024-09-16', '2025-01-25', '2024-08-19 08:00+07', '2024-09-07 23:59+07', false),
  ('20242', '2024/2025', 'genap',  'Semester Genap 2024/2025',  '2025-02-17', '2025-06-28', '2025-01-27 08:00+07', '2025-02-15 23:59+07', false),
  ('20251', '2025/2026', 'ganjil', 'Semester Ganjil 2025/2026', '2025-09-15', '2026-01-24', '2025-08-18 08:00+07', '2025-09-06 23:59+07', false),
  ('20252', '2025/2026', 'genap',  'Semester Genap 2025/2026',  '2026-02-16', '2026-06-27', '2026-01-26 08:00+07', '2026-02-14 23:59+07', false),
  -- Periode aktif: masa KRS (revisi) dibuat terbuka relatif terhadap waktu seed agar alur KRS bisa didemokan
  ('20261', '2026/2027', 'ganjil', 'Semester Ganjil 2026/2027', '2026-09-21', '2027-01-30', now() - interval '14 days', now() + interval '21 days', true);

-- ---------------------------------------------------------------------
-- 2. Akun (auth.users → trigger handle_new_user → profiles)
-- ---------------------------------------------------------------------
-- Admin
select public._seed_user('00000000-0000-4000-8000-0000000000a1', 'admin.demo@nexora.ac.id',
  '{"role":"admin","full_name":"Sri Wahyuni, S.E. (BAAK)"}');

-- Dosen (d1 = akun demo)
select public._seed_user(id::uuid, email, jsonb_build_object('role', 'dosen', 'full_name', name, 'nidn', nidn,
       'study_program_id', 'a0000000-0000-4000-8000-000000000001'))
from (values
  ('00000000-0000-4000-8000-0000000000d1', 'dosen.demo@nexora.ac.id',          'Dr. Arif Wicaksono, M.Kom.',      '0612058501'),
  ('00000000-0000-4000-8000-0000000000d2', 'retno.wulandari@nexora.ac.id',     'Dra. Retno Wulandari, M.Pd.',     '0603047202'),
  ('00000000-0000-4000-8000-0000000000d3', 'bagus.prasetyo@nexora.ac.id',      'Bagus Prasetyo, S.Kom., M.Cs.',   '0621098803'),
  ('00000000-0000-4000-8000-0000000000d4', 'endah.purwaningsih@nexora.ac.id',  'Dr. Endah Purwaningsih, M.Pd.',   '0617027904'),
  ('00000000-0000-4000-8000-0000000000d5', 'yusuf.hidayat@nexora.ac.id',       'Yusuf Hidayat, S.T., M.Kom.',     '0608118605'),
  ('00000000-0000-4000-8000-0000000000d6', 'rina.kartikasari@nexora.ac.id',    'Rina Kartikasari, S.Pd., M.Pd.',  '0625039006'),
  ('00000000-0000-4000-8000-0000000000d7', 'hendra.gunawan@nexora.ac.id',      'Hendra Gunawan, S.Kom., M.T.',    '0630078707'),
  ('00000000-0000-4000-8000-0000000000d8', 'dewi.anggraini@nexora.ac.id',      'Dewi Anggraini, S.S., M.Hum.',    '0611128408')
) as d(id, email, name, nidn);

-- Mahasiswa
create temp table _students (id uuid primary key, email text, name text, nim text, entry_year int,
                             semester int, advisor uuid, base numeric);
insert into _students values
  -- Angkatan 2024 (semester 5)
  ('00000000-0000-4000-8000-000000002401', 'mahasiswa.demo@nexora.ac.id',            'Muhammad Nurrahman Juliansyah',      '2454010001', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 86),
  ('00000000-0000-4000-8000-000000002402', 'fajar.nugroho@student.nexora.ac.id',     'Fajar Nugroho',         '2454010002', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 78),
  ('00000000-0000-4000-8000-000000002403', 'anisa.maharani@student.nexora.ac.id',    'Anisa Putri Maharani',  '2454010003', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 89),
  ('00000000-0000-4000-8000-000000002404', 'dimas.ardiansyah@student.nexora.ac.id',  'Dimas Ardiansyah',      '2454010004', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 72),
  ('00000000-0000-4000-8000-000000002405', 'salsabila.azzahra@student.nexora.ac.id', 'Salsabila Azzahra',     '2454010005', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 83),
  ('00000000-0000-4000-8000-000000002406', 'rizky.pratama@student.nexora.ac.id',     'Rizky Pratama',         '2454010006', 2024, 5, '00000000-0000-4000-8000-0000000000d2', 70),
  ('00000000-0000-4000-8000-000000002407', 'nadia.wardani@student.nexora.ac.id',     'Nadia Kusuma Wardani',  '2454010007', 2024, 5, '00000000-0000-4000-8000-0000000000d2', 87),
  ('00000000-0000-4000-8000-000000002408', 'galih.saputra@student.nexora.ac.id',     'Galih Saputra',         '2454010008', 2024, 5, '00000000-0000-4000-8000-0000000000d2', 75),
  ('00000000-0000-4000-8000-000000002409', 'intan.permatasari@student.nexora.ac.id', 'Intan Permatasari',     '2454010009', 2024, 5, '00000000-0000-4000-8000-0000000000d2', 81),
  ('00000000-0000-4000-8000-000000002410', 'yoga.aditya@student.nexora.ac.id',       'Yoga Aditya',           '2454010010', 2024, 5, '00000000-0000-4000-8000-0000000000d2', 69),
  -- Akun tambahan (permintaan pemilik proyek): riwayat smt 1–4, KRS periode aktif belum diisi
  ('00000000-0000-4000-8000-000000002411', 'abdulhafidz0987@nexora.ac.id',           'Abdul Hafidz',          '2454010011', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 80),
  ('00000000-0000-4000-8000-000000002412', 'muchammad.nur02@nexora.ac.id',           'Muchammad Nur',         '2454010012', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 84),
  ('00000000-0000-4000-8000-000000002413', 'galuhtirtakencana1203@nexora.ac.id',     'Galuh Tirta Kencana',   '2454010013', 2024, 5, '00000000-0000-4000-8000-0000000000d1', 82),
  -- Angkatan 2025 (semester 3)
  ('00000000-0000-4000-8000-000000002501', 'mahasiswa2.demo@nexora.ac.id',           'Bima Satria Wibowo',    '2554010001', 2025, 3, '00000000-0000-4000-8000-0000000000d1', 80),
  ('00000000-0000-4000-8000-000000002502', 'citra.ayuningtyas@student.nexora.ac.id', 'Citra Ayuningtyas',     '2554010002', 2025, 3, '00000000-0000-4000-8000-0000000000d1', 85),
  ('00000000-0000-4000-8000-000000002503', 'eko.prasetyo@student.nexora.ac.id',      'Eko Prasetyo',          '2554010003', 2025, 3, '00000000-0000-4000-8000-0000000000d1', 74),
  ('00000000-0000-4000-8000-000000002504', 'farah.nabila@student.nexora.ac.id',      'Farah Nabila',          '2554010004', 2025, 3, '00000000-0000-4000-8000-0000000000d1', 88),
  ('00000000-0000-4000-8000-000000002505', 'gilang.ramadhan@student.nexora.ac.id',   'Gilang Ramadhan',       '2554010005', 2025, 3, '00000000-0000-4000-8000-0000000000d1', 71),
  ('00000000-0000-4000-8000-000000002506', 'hana.safitri@student.nexora.ac.id',      'Hana Safitri',          '2554010006', 2025, 3, '00000000-0000-4000-8000-0000000000d3', 84),
  ('00000000-0000-4000-8000-000000002507', 'ilham.maulana@student.nexora.ac.id',     'Ilham Maulana',         '2554010007', 2025, 3, '00000000-0000-4000-8000-0000000000d3', 76),
  ('00000000-0000-4000-8000-000000002508', 'jihan.aulia@student.nexora.ac.id',       'Jihan Aulia',           '2554010008', 2025, 3, '00000000-0000-4000-8000-0000000000d3', 90),
  ('00000000-0000-4000-8000-000000002509', 'kevin.santoso@student.nexora.ac.id',     'Kevin Santoso',         '2554010009', 2025, 3, '00000000-0000-4000-8000-0000000000d3', 73),
  ('00000000-0000-4000-8000-000000002510', 'laras.arum@student.nexora.ac.id',        'Laras Sekar Arum',      '2554010010', 2025, 3, '00000000-0000-4000-8000-0000000000d3', 82);

select public._seed_user(id, email, jsonb_build_object(
  'role', 'mahasiswa', 'full_name', name, 'nim', nim, 'entry_year', entry_year, 'current_semester', semester,
  'advisor_id', advisor, 'study_program_id', 'a0000000-0000-4000-8000-000000000001'))
from _students;

-- Akun tambahan memakai kata sandi lokal sendiri
update auth.users set encrypted_password = extensions.crypt('Nexora2026', extensions.gen_salt('bf'))
where email in ('abdulhafidz0987@nexora.ac.id', 'muchammad.nur02@nexora.ac.id', 'galuhtirtakencana1203@nexora.ac.id');

-- Nama panggilan akun demo (dipakai di sapaan dashboard)
update public.profiles set nickname = 'Julian' where id = '00000000-0000-4000-8000-000000002401';

-- ---------------------------------------------------------------------
-- 3. Mata kuliah S1 Pendidikan Informatika (semester 1–6)
-- ---------------------------------------------------------------------
insert into public.courses (study_program_id, code, name, credits, recommended_semester, description, syllabus)
select 'a0000000-0000-4000-8000-000000000001', code, name, credits, sem, descr, public._seed_syllabus(topics)
from (values
  -- Semester 1
  ('PIF101', 'Pendidikan Pancasila', 2, 1, 'Nilai-nilai Pancasila sebagai dasar negara, ideologi, dan sistem etika.',
   array['Sejarah perumusan Pancasila','Pancasila sebagai dasar negara','Pancasila sebagai ideologi','Pancasila sebagai sistem filsafat','Pancasila sebagai sistem etika','Pancasila dan ilmu pengetahuan','Aktualisasi nilai Pancasila']),
  ('PIF102', 'Bahasa Indonesia', 2, 1, 'Bahasa Indonesia ragam ilmiah untuk penulisan akademik.',
   array['Ragam bahasa','Ejaan bahasa Indonesia (EYD)','Kalimat efektif','Pengembangan paragraf','Karya tulis ilmiah','Sitasi dan daftar pustaka','Presentasi ilmiah']),
  ('PIF103', 'Pengantar Pendidikan', 2, 1, 'Landasan, tujuan, dan sistem pendidikan nasional.',
   array['Hakikat pendidikan','Landasan pendidikan','Tujuan pendidikan nasional','Komponen pendidikan','Sistem pendidikan nasional','Profesi guru','Isu pendidikan kontemporer']),
  ('PIF104', 'Algoritma dan Pemrograman Dasar', 3, 1, 'Logika algoritma dan dasar pemrograman terstruktur.',
   array['Konsep algoritma dan flowchart','Variabel dan tipe data','Percabangan','Perulangan','Fungsi','Array','Pengurutan dan pencarian']),
  ('PIF105', 'Matematika Diskrit', 3, 1, 'Struktur diskrit sebagai fondasi ilmu komputer.',
   array['Logika proposisi','Himpunan','Relasi dan fungsi','Induksi matematika','Kombinatorika','Teori graf','Pohon']),
  ('PIF106', 'Pengantar Teknologi Informasi', 2, 1, 'Konsep dasar TIK dan perannya dalam pendidikan.',
   array['Sejarah komputer','Perangkat keras','Perangkat lunak','Internet dan web','Sistem informasi','TIK dalam pendidikan','Etika digital']),
  ('PIF107', 'Bahasa Inggris', 2, 1, 'Bahasa Inggris akademik untuk calon guru informatika.',
   array['Academic vocabulary','Reading comprehension','Grammar in context','Writing paragraphs','Listening skills','Presentation skills','English for IT']),
  -- Semester 2
  ('PIF201', 'Pendidikan Kewarganegaraan', 2, 2, 'Wawasan kebangsaan, demokrasi, dan negara hukum.',
   array['Identitas nasional','Integrasi nasional','Konstitusi','Hak dan kewajiban warga negara','Demokrasi','Negara hukum','Wawasan nusantara']),
  ('PIF202', 'Psikologi Pendidikan', 2, 2, 'Perkembangan dan karakteristik peserta didik.',
   array['Konsep psikologi pendidikan','Perkembangan peserta didik','Kecerdasan','Motivasi belajar','Perbedaan individual','Kesulitan belajar','Bimbingan konseling di sekolah']),
  ('PIF203', 'Struktur Data', 3, 2, 'Struktur data dasar dan implementasinya.',
   array['Array dan record','Linked list','Stack','Queue','Tree','Graph','Hashing']),
  ('PIF204', 'Sistem Digital', 3, 2, 'Logika digital dan rangkaian dasar.',
   array['Sistem bilangan','Aljabar Boolean','Gerbang logika','Peta Karnaugh','Flip-flop','Counter dan register','Rangkaian aritmetika']),
  ('PIF205', 'Kalkulus', 3, 2, 'Limit, turunan, integral, dan penerapannya.',
   array['Fungsi dan limit','Turunan','Aplikasi turunan','Integral tak tentu','Integral tentu','Aplikasi integral','Deret']),
  ('PIF206', 'Pemrograman Berorientasi Objek', 3, 2, 'Paradigma OOP dengan studi kasus aplikasi.',
   array['Konsep OOP','Class dan object','Enkapsulasi','Pewarisan','Polimorfisme','Interface dan abstract class','Exception handling']),
  ('PIF207', 'Statistika Pendidikan', 2, 2, 'Statistika deskriptif dan inferensial untuk penelitian pendidikan.',
   array['Statistika deskriptif','Distribusi frekuensi','Ukuran pemusatan dan penyebaran','Probabilitas','Distribusi normal','Uji hipotesis','Korelasi dan regresi']),
  -- Semester 3
  ('PIF301', 'Basis Data', 3, 3, 'Perancangan dan implementasi basis data relasional dengan SQL.',
   array['Kontrak kuliah dan konsep basis data','Model data dan ERD','Model relasional','Normalisasi 1NF–3NF','DDL: tabel dan constraint','DML: insert, update, delete','Query SELECT dasar',
         'JOIN antar tabel','Agregasi dan GROUP BY','Subquery dan view','Index dan optimasi query','Transaksi dan konkurensi','Keamanan dan hak akses','Presentasi proyek basis data']),
  ('PIF302', 'Pemrograman Web', 3, 3, 'Pengembangan aplikasi web modern dari frontend hingga deployment.',
   array['Kontrak kuliah dan arsitektur web','HTML semantik','CSS dasar dan box model','Layout Flexbox dan Grid','Desain responsif','JavaScript dasar','DOM dan event',
         'Fetch API dan JSON','Framework frontend (React)','Komponen dan state','Routing dan form','Backend dan REST API','Deployment aplikasi web','Presentasi proyek web']),
  ('PIF303', 'Organisasi dan Arsitektur Komputer', 3, 3, 'Struktur internal komputer dan cara kerja CPU.',
   array['Kontrak kuliah dan sejarah komputer','Sistem bilangan dan representasi data','Gerbang logika','Rangkaian kombinasional','Rangkaian sekuensial','Arsitektur von Neumann','Set instruksi',
         'Bahasa rakitan','CPU dan pipelining','Hierarki memori dan cache','Sistem I/O dan interupsi','Penyimpanan sekunder','Arsitektur paralel dan multicore','Presentasi tren arsitektur']),
  ('PIF304', 'Belajar dan Pembelajaran', 2, 3, 'Teori belajar dan model-model pembelajaran.',
   array['Kontrak kuliah dan hakikat belajar','Teori behaviorisme','Teori kognitivisme','Teori konstruktivisme','Teori humanistik','Gaya dan motivasi belajar','Faktor yang memengaruhi belajar',
         'Model pembelajaran langsung','Pembelajaran berbasis masalah','Pembelajaran berbasis proyek','Pembelajaran kooperatif','Pembelajaran berdiferensiasi','Pembelajaran abad 21','Presentasi rancangan pembelajaran']),
  ('PIF305', 'Kurikulum dan Pembelajaran TIK', 2, 3, 'Kurikulum Merdeka dan perangkat ajar informatika.',
   array['Kontrak kuliah dan konsep kurikulum','Sejarah kurikulum di Indonesia','Kurikulum Merdeka','Capaian pembelajaran informatika','Elemen berpikir komputasional','Alur tujuan pembelajaran','Modul ajar informatika',
         'Asesmen diagnostik','Asesmen formatif dan sumatif','Projek penguatan profil pelajar','Integrasi TIK lintas mata pelajaran','Telaah buku teks informatika','Evaluasi kurikulum','Presentasi perangkat ajar']),
  ('PIF306', 'Aljabar Linear', 3, 3, 'Matriks, ruang vektor, dan transformasi linear.',
   array['Kontrak kuliah dan sistem persamaan linear','Eliminasi Gauss–Jordan','Matriks dan operasinya','Invers matriks','Determinan','Vektor di R2 dan R3','Hasil kali titik dan silang',
         'Ruang vektor','Basis dan dimensi','Transformasi linear','Nilai dan vektor eigen','Diagonalisasi','Aplikasi aljabar linear dalam grafika','Review dan latihan']),
  ('PIF307', 'Pendidikan Agama', 2, 3, 'Nilai-nilai keagamaan dalam kehidupan akademik dan profesi guru.',
   array['Kontrak kuliah dan tujuan pendidikan agama','Hakikat manusia dan agama','Etika dan akhlak mulia','Moderasi beragama','Toleransi dan kerukunan','Agama dan ilmu pengetahuan','Agama dan teknologi',
         'Etika bermedia digital','Kepemimpinan berlandaskan nilai','Keluarga dan masyarakat','Agama dan lingkungan hidup','Agama dan profesi guru','Studi kasus nilai keagamaan','Refleksi dan presentasi']),
  -- Semester 4
  ('PIF401', 'Jaringan Komputer', 3, 4, 'Konsep dan praktik jaringan komputer.',
   array['Model OSI dan TCP/IP','Media transmisi','Pengalamatan IP','Subnetting','Routing','Layanan jaringan','Jaringan nirkabel']),
  ('PIF402', 'Sistem Operasi', 3, 4, 'Manajemen proses, memori, dan berkas pada sistem operasi.',
   array['Konsep sistem operasi','Proses dan thread','Penjadwalan CPU','Sinkronisasi','Deadlock','Manajemen memori','Sistem berkas']),
  ('PIF403', 'Rekayasa Perangkat Lunak', 3, 4, 'Siklus hidup dan praktik rekayasa perangkat lunak.',
   array['Konsep RPL','Model proses pengembangan','Analisis kebutuhan','Pemodelan UML','Desain perangkat lunak','Pengujian perangkat lunak','Manajemen proyek']),
  ('PIF404', 'Strategi Pembelajaran Informatika', 3, 4, 'Strategi mengajar informatika di sekolah.',
   array['Konsep strategi pembelajaran','Unplugged computing','Pembelajaran berbasis proyek informatika','Berpikir komputasional','Pemrograman visual (Scratch)','Pembelajaran kolaboratif','Asesmen pembelajaran informatika']),
  ('PIF405', 'Media Pembelajaran Interaktif', 3, 4, 'Perancangan dan pengembangan media pembelajaran digital.',
   array['Konsep media pembelajaran','Prinsip desain multimedia','Storyboard','Media berbasis web','Video pembelajaran','Kuis interaktif','Evaluasi media']),
  ('PIF406', 'Evaluasi Pembelajaran', 3, 4, 'Perancangan instrumen dan analisis hasil belajar.',
   array['Konsep evaluasi','Taksonomi Bloom','Penyusunan kisi-kisi','Tes objektif','Tes uraian','Asesmen autentik','Analisis butir soal']),
  -- Semester 5 (aktif untuk angkatan 2024)
  ('PIF501', 'Kecerdasan Buatan', 3, 5, 'Konsep dan penerapan kecerdasan buatan, termasuk etika AI di pendidikan.',
   array['Kontrak kuliah dan sejarah AI','Agen cerdas dan lingkungan','Pencarian buta (BFS, DFS)','Pencarian heuristik (A*)','Constraint satisfaction problem','Representasi pengetahuan dan logika','Penalaran probabilistik',
         'Pengantar machine learning','Regresi dan klasifikasi','Decision tree dan k-NN','Jaringan saraf tiruan','Pemrosesan bahasa alami','Etika AI dalam pendidikan','Presentasi proyek AI']),
  ('PIF502', 'Pemrograman Mobile', 3, 5, 'Pengembangan aplikasi mobile lintas platform dengan Flutter.',
   array['Kontrak kuliah dan ekosistem mobile','Desain antarmuka mobile','Dasar bahasa Dart','Widget dan layout Flutter','State management dasar','Navigasi dan routing','Form dan validasi input',
         'Networking dan REST API','Penyimpanan lokal','Integrasi backend Supabase','Autentikasi pengguna','Notifikasi dan izin perangkat','Pengujian dan publikasi aplikasi','Presentasi aplikasi edukasi']),
  ('PIF503', 'Interaksi Manusia dan Komputer', 3, 5, 'Desain berpusat pengguna dan evaluasi usability.',
   array['Kontrak kuliah dan konsep IMK','Faktor manusia dan kognisi','Prinsip desain dan heuristik Nielsen','User research dan persona','User journey dan task analysis','Arsitektur informasi','Wireframing',
         'Prototyping interaktif','Desain visual dan tipografi','Aksesibilitas (WCAG)','Usability testing','Evaluasi heuristik','Desain aplikasi pendidikan','Presentasi proyek desain']),
  ('PIF504', 'Microteaching', 3, 5, 'Latihan keterampilan dasar mengajar dalam kelas terbatas.',
   array['Kontrak kuliah dan konsep pembelajaran mikro','Keterampilan membuka dan menutup pelajaran','Keterampilan menjelaskan','Keterampilan bertanya','Keterampilan memberi penguatan','Keterampilan mengadakan variasi','Penyusunan modul ajar',
         'Membimbing diskusi kelompok kecil','Keterampilan mengelola kelas','Praktik mengajar terbatas 1','Praktik mengajar terbatas 2','Refleksi dan umpan balik sejawat','Praktik mengajar terpadu','Evaluasi penampilan mengajar']),
  ('PIF505', 'E-Learning dan LMS', 3, 5, 'Perancangan pembelajaran daring dan pengelolaan Learning Management System.',
   array['Kontrak kuliah dan konsep e-learning','Teori belajar dalam e-learning','Model blended dan flipped learning','Ragam platform LMS','Desain instruksional ADDIE','Merancang kursus daring','Konten multimedia interaktif',
         'Asesmen daring dan bank soal','Forum dan kolaborasi daring','Learning analytics','Gamifikasi pembelajaran','Aksesibilitas konten digital','Evaluasi efektivitas e-learning','Presentasi kursus daring']),
  ('PIF506', 'Metodologi Penelitian Pendidikan', 3, 5, 'Jenis, desain, dan penulisan proposal penelitian pendidikan.',
   array['Kontrak kuliah dan hakikat penelitian','Identifikasi dan rumusan masalah','Kajian pustaka','Kerangka berpikir dan hipotesis','Penelitian kuantitatif','Penelitian kualitatif','Penelitian tindakan kelas',
         'Penelitian pengembangan (R&D)','Populasi, sampel, dan teknik sampling','Instrumen dan validitas','Teknik analisis data','Penulisan proposal','Etika dan sitasi ilmiah','Seminar proposal']),
  ('PIF507', 'Keamanan Informasi', 2, 5, 'Prinsip keamanan informasi dan literasi keamanan digital.',
   array['Kontrak kuliah dan CIA triad','Ancaman dan kerentanan','Kriptografi klasik','Kriptografi modern','Autentikasi dan manajemen akses','Keamanan jaringan','Keamanan aplikasi web (OWASP)',
         'Injeksi SQL dan XSS','Keamanan basis data dan RLS','Malware dan rekayasa sosial','Kebijakan keamanan informasi','Manajemen insiden','Literasi keamanan digital di sekolah','Presentasi studi kasus']),
  -- Semester 6 (katalog)
  ('PIF601', 'Pengembangan Bahan Ajar Digital', 3, 6, 'Produksi bahan ajar digital untuk pembelajaran informatika.',
   array['Analisis kebutuhan bahan ajar','Desain bahan ajar','E-book interaktif','Video tutorial','Simulasi dan animasi','Uji kelayakan','Diseminasi bahan ajar']),
  ('PIF602', 'Data Mining', 3, 6, 'Teknik penggalian pola dari data pendidikan.',
   array['Konsep data mining','Praproses data','Klasifikasi','Klastering','Aturan asosiasi','Evaluasi model','Educational data mining']),
  ('PIF603', 'Kewirausahaan', 2, 6, 'Pola pikir dan praktik kewirausahaan berbasis teknologi.',
   array['Konsep kewirausahaan','Ide dan peluang usaha','Model bisnis kanvas','Pemasaran digital','Studi kelayakan','Pitching','Edupreneur']),
  ('PIF604', 'Komputasi Awan', 3, 6, 'Konsep dan layanan cloud computing.',
   array['Konsep cloud computing','Model layanan IaaS, PaaS, SaaS','Virtualisasi','Kontainer','Basis data di cloud','Keamanan cloud','Deployment aplikasi'])
) as c(code, name, credits, sem, descr, topics);

-- ---------------------------------------------------------------------
-- 4. Kelas
-- ---------------------------------------------------------------------
-- 4.1 Kelas historis (satu kelas A per mata kuliah per periode)
create temp table _cohort_plan (entry_year int, sem int, code text);
insert into _cohort_plan values
  (2024, 1, '20241'), (2024, 2, '20242'), (2024, 3, '20251'), (2024, 4, '20252'),
  (2025, 1, '20251'), (2025, 2, '20252');

with src as (
  select c.id as course_id, p.id as period_id, c.credits, c.code,
         row_number() over (partition by p.id order by c.code) as rn
  from (select distinct sem, code from _cohort_plan) plan
  join public.courses c on c.recommended_semester = plan.sem
  join public.academic_periods p on p.code = plan.code
)
insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room, capacity)
select course_id, period_id,
       ('00000000-0000-4000-8000-0000000000d' || (1 + abs(hashtext(code)) % 8))::uuid,
       'A',
       (array['senin','selasa','rabu','kamis','jumat','sabtu'])[1 + (rn - 1) % 6]::public.day_of_week,
       (array['07:30','10:00','13:00']::time[])[1 + ((rn - 1) / 6) % 3],
       (array['07:30','10:00','13:00']::time[])[1 + ((rn - 1) / 6) % 3] + make_interval(mins => credits * 50),
       'Ruang ' || (200 + rn), 40
from src;

-- 4.2 Kelas periode aktif 20261 (jadwal nyata, tanpa bentrok dosen; PIF502-B sengaja bentrok dengan PIF501-A)
insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room, capacity)
select c.id, (select id from public.academic_periods where code = '20261'), v.lecturer::uuid, v.cls,
       v.day::public.day_of_week, v.st::time, v.et::time, v.room, v.cap
from (values
  ('PIF501', 'A', 'senin',  '07:30', '10:00', 'Lab Komputer 1',     '00000000-0000-4000-8000-0000000000d1', 40),
  ('PIF502', 'A', 'selasa', '07:30', '10:00', 'Lab Komputer 2',     '00000000-0000-4000-8000-0000000000d3', 40),
  ('PIF502', 'B', 'senin',  '08:00', '10:30', 'Lab Komputer 2',     '00000000-0000-4000-8000-0000000000d3', 30),
  ('PIF503', 'A', 'rabu',   '10:00', '12:30', 'Ruang 301',          '00000000-0000-4000-8000-0000000000d5', 40),
  ('PIF504', 'A', 'kamis',  '07:30', '10:00', 'Lab Microteaching',  '00000000-0000-4000-8000-0000000000d2', 40),
  ('PIF505', 'A', 'jumat',  '08:00', '10:30', 'Lab Komputer 1',     '00000000-0000-4000-8000-0000000000d1', 40),
  ('PIF506', 'A', 'jumat',  '13:00', '15:30', 'Ruang 302',          '00000000-0000-4000-8000-0000000000d4', 40),
  ('PIF507', 'A', 'sabtu',  '08:00', '09:40', 'Ruang 301',          '00000000-0000-4000-8000-0000000000d7', 40),
  ('PIF301', 'A', 'senin',  '10:15', '12:45', 'Lab Komputer 1',     '00000000-0000-4000-8000-0000000000d1', 40),
  ('PIF301', 'B', 'rabu',   '13:00', '15:30', 'Lab Komputer 1',     '00000000-0000-4000-8000-0000000000d1', 30),
  ('PIF302', 'A', 'selasa', '10:15', '12:45', 'Lab Komputer 2',     '00000000-0000-4000-8000-0000000000d7', 40),
  ('PIF303', 'A', 'rabu',   '07:30', '10:00', 'Ruang 302',          '00000000-0000-4000-8000-0000000000d5', 40),
  ('PIF304', 'A', 'kamis',  '10:15', '11:55', 'Ruang 201',          '00000000-0000-4000-8000-0000000000d6', 40),
  ('PIF305', 'A', 'kamis',  '13:00', '14:40', 'Ruang 201',          '00000000-0000-4000-8000-0000000000d2', 40),
  ('PIF306', 'A', 'jumat',  '13:00', '15:30', 'Ruang 303',          '00000000-0000-4000-8000-0000000000d3', 40),
  ('PIF307', 'A', 'sabtu',  '10:00', '11:40', 'Ruang 201',          '00000000-0000-4000-8000-0000000000d6', 40)
) as v(code, cls, day, st, et, room, lecturer, cap)
join public.courses c on c.code = v.code;

-- Bobot kustom untuk variasi (dosen dapat mengubahnya)
update public.course_classes cc set weight_assignment = 40, weight_mid = 25, weight_final = 25, weight_attendance = 10
from public.courses c
where c.id = cc.course_id and c.code in ('PIF505', 'PIF502')
  and cc.period_id = (select id from public.academic_periods where code = '20261');

-- ---------------------------------------------------------------------
-- 5. Riwayat akademik (KRS disetujui + nilai final)
-- ---------------------------------------------------------------------
insert into public.krs (student_id, period_id, status, max_credits, submitted_at, reviewed_by, reviewed_at)
select s.id, p.id, 'approved', 24, p.krs_open_at + interval '2 days', s.advisor, p.krs_open_at + interval '3 days'
from _cohort_plan cp
join _students s on s.entry_year = cp.entry_year
join public.academic_periods p on p.code = cp.code;

insert into public.krs_items (krs_id, class_id)
select k.id, cc.id
from public.krs k
join _students s on s.id = k.student_id
join public.academic_periods p on p.id = k.period_id
join _cohort_plan cp on cp.entry_year = s.entry_year and cp.code = p.code
join public.course_classes cc on cc.period_id = p.id
join public.courses c on c.id = cc.course_id and c.recommended_semester = cp.sem;

update public.krs k set total_credits = sub.total
from (select i.krs_id, sum(c.credits)::smallint as total
      from public.krs_items i join public.course_classes cc on cc.id = i.class_id
      join public.courses c on c.id = cc.course_id group by i.krs_id) sub
where sub.krs_id = k.id;

insert into public.enrollments (student_id, class_id, krs_id, status, enrolled_at)
select k.student_id, i.class_id, k.id, 'completed', k.reviewed_at
from public.krs k join public.krs_items i on i.krs_id = k.id
where k.status = 'approved';

insert into public.grades (enrollment_id, assignment_score, mid_score, final_score, attendance_score, is_finalized, finalized_at)
select e.id,
       public._seed_score(e.id || 'tugas', s.base + 3),
       public._seed_score(e.id || 'uts',   s.base),
       public._seed_score(e.id || 'uas',   s.base - 2),
       public._seed_score(e.id || 'hadir', 93, 12),
       true, (p.end_date + 7)::timestamptz
from public.enrollments e
join _students s on s.id = e.student_id
join public.course_classes cc on cc.id = e.class_id
join public.academic_periods p on p.id = cc.period_id;

-- ---------------------------------------------------------------------
-- 6. KRS periode aktif
-- ---------------------------------------------------------------------
create temp table _active_krs (student_id uuid, status public.krs_status, class_set text, note text);
insert into _active_krs values
  ('00000000-0000-4000-8000-000000002401', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002402', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002403', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002404', 'submitted', 'S5',      null),
  ('00000000-0000-4000-8000-000000002405', 'submitted', 'S5',      null),
  ('00000000-0000-4000-8000-000000002406', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002407', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002408', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002409', 'approved',  'S5',      null),
  ('00000000-0000-4000-8000-000000002410', 'rejected',  'S5-507',  'Mohon tambahkan mata kuliah Keamanan Informasi sesuai rencana studi semester 5, lalu ajukan ulang.'),
  -- 2501 (mahasiswa2.demo) sengaja belum memiliki KRS
  ('00000000-0000-4000-8000-000000002502', 'submitted', 'S3A',     null),
  ('00000000-0000-4000-8000-000000002503', 'approved',  'S3A',     null),
  ('00000000-0000-4000-8000-000000002504', 'approved',  'S3A',     null),
  ('00000000-0000-4000-8000-000000002505', 'approved',  'S3A',     null),
  ('00000000-0000-4000-8000-000000002506', 'approved',  'S3A',     null),
  ('00000000-0000-4000-8000-000000002507', 'approved',  'S3A',     null),
  ('00000000-0000-4000-8000-000000002508', 'approved',  'S3B',     null),
  ('00000000-0000-4000-8000-000000002509', 'approved',  'S3B',     null),
  ('00000000-0000-4000-8000-000000002510', 'approved',  'S3B',     null);

insert into public.krs (student_id, period_id, status, max_credits, submitted_at, reviewed_by, reviewed_at, review_note)
select a.student_id, p.id, a.status, public.get_max_credits(a.student_id),
       p.krs_open_at + interval '1 day',
       case when a.status in ('approved', 'rejected') then s.advisor end,
       case when a.status in ('approved', 'rejected') then p.krs_open_at + interval '2 days' end,
       a.note
from _active_krs a
join _students s on s.id = a.student_id
cross join (select * from public.academic_periods where code = '20261') p;

insert into public.krs_items (krs_id, class_id)
select k.id, cc.id
from public.krs k
join _active_krs a on a.student_id = k.student_id
join public.academic_periods p on p.id = k.period_id and p.code = '20261'
join public.course_classes cc on cc.period_id = p.id
join public.courses c on c.id = cc.course_id
where (a.class_set = 'S5'     and c.recommended_semester = 5 and cc.class_name = 'A')
   or (a.class_set = 'S5-507' and c.recommended_semester = 5 and cc.class_name = 'A' and c.code <> 'PIF507')
   or (a.class_set = 'S3A'    and c.recommended_semester = 3 and cc.class_name = 'A')
   or (a.class_set = 'S3B'    and c.recommended_semester = 3
       and ((c.code = 'PIF301' and cc.class_name = 'B') or (c.code <> 'PIF301' and cc.class_name = 'A')));

update public.krs k set total_credits = sub.total
from (select i.krs_id, sum(c.credits)::smallint as total
      from public.krs_items i join public.course_classes cc on cc.id = i.class_id
      join public.courses c on c.id = cc.course_id group by i.krs_id) sub
where sub.krs_id = k.id and k.period_id = (select id from public.academic_periods where code = '20261');

insert into public.enrollments (student_id, class_id, krs_id, status, enrolled_at)
select k.student_id, i.class_id, k.id, 'active', k.reviewed_at
from public.krs k
join public.krs_items i on i.krs_id = k.id
where k.status = 'approved' and k.period_id = (select id from public.academic_periods where code = '20261');

-- Nilai berjalan: UTS (pertemuan 8) sudah dinilai, UAS belum
insert into public.grades (enrollment_id, mid_score)
select e.id, public._seed_score(e.id || 'uts-aktif', s.base, 18)
from public.enrollments e
join _students s on s.id = e.student_id
join public.course_classes cc on cc.id = e.class_id
where cc.period_id = (select id from public.academic_periods where code = '20261');

-- ---------------------------------------------------------------------
-- 7. Absensi periode aktif (pertemuan 1–13, sudah ditutup)
-- ---------------------------------------------------------------------
insert into public.attendance_sessions (class_id, meeting_number, topic, token, opened_by, opened_at, expires_at, closed_at)
select cc.id, m, c.syllabus -> (m - 1) ->> 'topic', public.generate_attendance_token(), cc.lecturer_id,
       t.opened_at, t.opened_at + interval '15 minutes', t.opened_at + interval '15 minutes'
from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
cross join generate_series(1, 13) as m
cross join lateral (
  select ((p.start_date + (m - 1) * 7
           + (array_position(array['senin','selasa','rabu','kamis','jumat','sabtu'], cc.day::text) - 1))
          + cc.start_time) at time zone 'Asia/Jakarta' + interval '10 minutes' as opened_at
) t
where exists (select 1 from public.enrollments e where e.class_id = cc.id);

insert into public.attendance_records (session_id, student_id, status, method, checked_in_at, note, updated_by)
select s.id, e.student_id, st.status, st.method,
       case when st.status = 'hadir' then s.opened_at + make_interval(mins => h % 12) end,
       case st.status when 'izin' then 'Surat izin keperluan keluarga'
                      when 'sakit' then 'Surat keterangan dokter' end,
       case when st.method = 'manual' then s.opened_by end
from public.attendance_sessions s
join public.enrollments e on e.class_id = s.class_id and e.status = 'active'
cross join lateral (select abs(hashtext(s.id::text || e.student_id::text)) % 100 as h) hh
cross join lateral (
  select
    case
      when e.student_id = '00000000-0000-4000-8000-000000002401' then
        case when h < 94 then 'hadir' when h < 97 then 'izin' else 'sakit' end
      else case when h < 87 then 'hadir' when h < 92 then 'izin' when h < 95 then 'sakit' else 'alpha' end
    end::public.attendance_status as status
) st0
cross join lateral (
  select st0.status,
         case when st0.status = 'hadir' then (case when h % 2 = 0 then 'token' else 'qr' end)
              else 'manual' end::public.attendance_method as method
) st;

-- Hitung attendance_score dari sesi yang sudah ditutup
do $$
declare r record;
begin
  for r in
    select distinct on (s.class_id) s.id
    from public.attendance_sessions s order by s.class_id, s.meeting_number desc
  loop
    perform public._close_attendance_session(r.id, null);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 8. Materi pertemuan (tautan referensi terbuka)
-- ---------------------------------------------------------------------
create temp table _refs (code text primary key, urls text[]);
insert into _refs values
  ('PIF501', array['https://www.elementsofai.com/', 'https://id.wikipedia.org/wiki/Kecerdasan_buatan']),
  ('PIF502', array['https://docs.flutter.dev/get-started', 'https://dart.dev/language']),
  ('PIF503', array['https://www.nngroup.com/articles/ten-usability-heuristics/', 'https://www.w3.org/WAI/fundamentals/accessibility-intro/']),
  ('PIF504', array['https://en.wikipedia.org/wiki/Microteaching', 'https://www.edutopia.org/']),
  ('PIF505', array['https://docs.moodle.org/', 'https://en.wikipedia.org/wiki/Learning_management_system']),
  ('PIF506', array['https://en.wikipedia.org/wiki/Educational_research', 'https://scholar.google.com/']),
  ('PIF507', array['https://owasp.org/www-project-top-ten/', 'https://supabase.com/docs/guides/database/postgres/row-level-security']),
  ('PIF301', array['https://www.postgresql.org/docs/current/tutorial.html', 'https://supabase.com/docs/guides/database/overview']),
  ('PIF302', array['https://developer.mozilla.org/id/docs/Learn', 'https://web.dev/learn']),
  ('PIF303', array['https://en.wikipedia.org/wiki/Computer_architecture', 'https://www.nand2tetris.org/']),
  ('PIF304', array['https://en.wikipedia.org/wiki/Learning_theory_(education)', 'https://www.edutopia.org/']),
  ('PIF305', array['https://kurikulum.kemdikbud.go.id/', 'https://en.wikipedia.org/wiki/Computational_thinking']),
  ('PIF306', array['https://www.khanacademy.org/math/linear-algebra', 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/']),
  ('PIF307', array['https://id.wikipedia.org/wiki/Moderasi_beragama', 'https://www.kemenag.go.id/']);

insert into public.materials (class_id, meeting_number, title, description, type, external_url, sort_order, uploaded_by, created_at)
select cc.id, m, c.syllabus -> (m - 1) ->> 'topic',
       'Bacaan dan referensi pendukung pertemuan ' || m || '. Pelajari sebelum kelas dimulai.',
       'link', r.urls[1 + (m % array_length(r.urls, 1))], 0, cc.lecturer_id,
       (p.start_date + (m - 1) * 7 - 2)::timestamptz
from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
join _refs r on r.code = c.code
cross join generate_series(1, 13) as m
where m <> 8;

-- ---------------------------------------------------------------------
-- 9. Tugas & submission (tanpa notifikasi massal saat seed)
-- ---------------------------------------------------------------------
alter table public.assignments disable trigger trg_notify_assignment;

insert into public.assignments (class_id, meeting_number, title, instructions, due_at, max_score, weight,
                                allowed_extensions, max_file_mb, allow_late, created_by, created_at)
select cc.id, t.meeting, t.title, t.instructions, t.due_at, 100, t.weight, t.exts, t.max_mb, t.allow_late,
       cc.lecturer_id, t.due_at - interval '14 days'
from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
cross join lateral (values
  (3::smallint, 'Tugas 1: ' || (c.syllabus -> 2 ->> 'topic'),
   format(E'## Tujuan\nMahasiswa mampu menjelaskan **%s** dengan bahasa sendiri.\n\n## Instruksi\n1. Buat ringkasan 2–3 halaman.\n2. Sertakan minimal 3 referensi (buku/jurnal).\n3. Tambahkan satu contoh penerapan di sekolah.\n\n## Format\n- PDF atau DOCX, maks. 10 MB\n- Nama berkas: `NIM_Nama_Tugas1`', c.syllabus -> 2 ->> 'topic'),
   now() - interval '40 days', 1::numeric, array['pdf','docx'], 10::smallint, true),
  (10::smallint, 'Tugas 2: Studi Kasus ' || (c.syllabus -> 9 ->> 'topic'),
   format(E'## Tujuan\nMenerapkan konsep **%s** pada studi kasus nyata.\n\n## Instruksi\n1. Pilih satu kasus dari sekolah mitra atau lingkungan kampus.\n2. Analisis masalah dan usulkan solusi.\n3. Lampirkan dokumentasi pendukung.\n\n## Format\n- PDF, DOCX, atau ZIP, maks. 10 MB', c.syllabus -> 9 ->> 'topic'),
   now() - interval '2 days', 1::numeric, array['pdf','docx','zip'], 10::smallint, true),
  (13::smallint, 'Proyek Akhir: ' || c.name,
   E'## Deskripsi\nKembangkan proyek akhir yang mengintegrasikan materi pertemuan 1–13.\n\n## Luaran\n1. Laporan proyek (PDF).\n2. Berkas pendukung (kode/media) dalam satu ZIP.\n\n## Catatan\n- Pengumpulan **tidak menerima keterlambatan**.\n- Maks. 25 MB.',
   now() + interval '5 days', 2::numeric, array['pdf','zip'], 25::smallint, false)
) as t(meeting, title, instructions, due_at, weight, exts, max_mb, allow_late)
where exists (select 1 from public.enrollments e where e.class_id = cc.id);

alter table public.assignments enable trigger trg_notify_assignment;

-- Submission: Tugas 1 semua dinilai; Tugas 2 menunggu penilaian (ada yang terlambat); Proyek sebagian mengumpulkan awal
insert into public.submissions (assignment_id, student_id, storage_path, file_name, file_size, mime_type,
                                status, submitted_at, score, feedback, graded_by, graded_at)
select a.id, e.student_id,
       a.id || '/' || e.student_id || '/' || (extract(epoch from sub.at) * 1000)::bigint || '-' || sub.fname,
       sub.fname, 180000 + (h * 3517) % 900000,
       case when sub.fname like '%.zip' then 'application/zip' else 'application/pdf' end,
       sub.status, sub.at,
       case when sub.status = 'graded' then sub.score end,
       case when sub.status = 'graded' then
         case when sub.score >= 85 then 'Sangat baik! Analisis runtut dan didukung referensi yang relevan.'
              when sub.score >= 75 then 'Baik. Perdalam pembahasan pada bagian kesimpulan.'
              else 'Cukup. Perhatikan kembali instruksi dan lengkapi bagian yang belum dibahas.' end end,
       case when sub.status = 'graded' then a.created_by end,
       case when sub.status = 'graded' then a.due_at + interval '6 days' end
from public.assignments a
join public.enrollments e on e.class_id = a.class_id and e.status = 'active'
join _students st on st.id = e.student_id
cross join lateral (select abs(hashtext(a.id::text || e.student_id::text)) % 100 as h) hh
cross join lateral (
  select
    case when a.meeting_number = 3 then 'graded'
         when a.meeting_number = 10 and h >= 85 then 'late'
         else 'submitted' end::public.submission_status as status,
    case when a.meeting_number = 10 and h >= 85 then a.due_at + make_interval(hours => 3 + h % 20)
         else a.due_at - make_interval(hours => 6 + h % 60) end as at,
    public._seed_score(a.id::text || e.student_id::text, st.base + 2, 20) as score,
    st.nim || '_' || replace(initcap(split_part(st.name, ' ', 1)), ' ', '') || '_' ||
      case a.meeting_number when 3 then 'Tugas1.pdf' when 10 then 'Tugas2.pdf' else 'ProyekAkhir.zip' end as fname
) sub
where (a.meeting_number = 3 and h < 95)
   or (a.meeting_number = 10 and h < 92)
   or (a.meeting_number = 13 and h < 25 and e.student_id <> '00000000-0000-4000-8000-000000002401');

-- Rata-rata tugas untuk semua peserta aktif (termasuk yang tidak mengumpulkan)
do $$
declare r record;
begin
  for r in
    select e.class_id, e.student_id from public.enrollments e
    join public.course_classes cc on cc.id = e.class_id
    join public.academic_periods p on p.id = cc.period_id and p.is_active
  loop
    perform public.recompute_assignment_score(r.class_id, r.student_id);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 10. Pengumuman
-- ---------------------------------------------------------------------
alter table public.announcements disable trigger trg_notify_announcement;

insert into public.announcements (class_id, author_id, audience, title, body, is_pinned, published_at) values
  (null, '00000000-0000-4000-8000-0000000000a1', 'all', 'Masa Revisi KRS Semester Ganjil 2026/2027',
   E'Masa revisi Kartu Rencana Studi dibuka hingga **' || to_char((now() + interval '21 days') at time zone 'Asia/Jakarta', 'DD-MM-YYYY') || E'**.\n\nMahasiswa yang belum mengajukan KRS wajib berkonsultasi dengan Dosen Wali masing-masing. KRS yang belum disetujui hingga batas waktu dinyatakan tidak aktif.',
   true, now() - interval '13 days'),
  (null, '00000000-0000-4000-8000-0000000000a1', 'mahasiswa', 'Jadwal Ujian Akhir Semester Ganjil 2026/2027',
   E'UAS dilaksanakan pada pertemuan ke-16 sesuai jadwal kuliah masing-masing. Pastikan kehadiran minimal **75%** sebagai syarat mengikuti UAS. Cek rekap kehadiran Anda di menu Absensi.',
   false, now() - interval '5 days'),
  (null, '00000000-0000-4000-8000-0000000000a1', 'dosen', 'Batas Input Nilai Akhir Semester Ganjil',
   E'Dosen pengampu dimohon melakukan finalisasi nilai paling lambat 7 hari setelah UAS melalui menu Gradebook. Nilai yang telah difinalisasi hanya dapat diubah melalui BAAK.',
   false, now() - interval '3 days'),
  (null, '00000000-0000-4000-8000-0000000000a1', 'all', 'Batas Pembayaran UKT Semester Genap 2026/2027',
   E'Pembayaran UKT semester genap dapat dilakukan mulai bulan depan melalui bank mitra. Informasi rinci akan diumumkan oleh Biro Keuangan.',
   false, now() - interval '1 day');

insert into public.announcements (class_id, author_id, audience, title, body, is_pinned, published_at)
select cc.id, cc.lecturer_id, 'all', v.title, v.body, v.pinned, now() - v.ago
from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
join (values
  ('PIF505', 'A', 'Proyek Akhir: Kursus Daring Mini',
   E'Proyek akhir berupa kursus daring mini (minimal 3 modul) di LMS pilihan. Laporan dan tautan kursus dikumpulkan melalui menu Tugas. Konsultasi proyek dibuka setiap Jumat setelah kelas.',
   true, interval '6 days'),
  ('PIF501', 'A', 'Dataset Praktikum Klasifikasi',
   E'Dataset untuk praktikum decision tree dan k-NN sudah tersedia di materi pertemuan 10. Silakan unduh sebelum kelas.',
   false, interval '9 days'),
  ('PIF301', 'A', 'Kuis JOIN Pekan Depan',
   E'Pekan depan ada kuis singkat 20 menit tentang JOIN dan agregasi. Pelajari kembali materi pertemuan 9–10.',
   false, interval '4 days')
) as v(code, cls, title, body, pinned, ago) on v.code = c.code and v.cls = cc.class_name;

alter table public.announcements enable trigger trg_notify_announcement;

-- ---------------------------------------------------------------------
-- 11. Notifikasi contoh untuk akun demo
-- ---------------------------------------------------------------------
insert into public.notifications (user_id, type, title, body, link, read_at, created_at)
select '00000000-0000-4000-8000-0000000000d1', 'krs_submitted', 'Pengajuan KRS baru',
       pr.full_name || ' (' || pr.nim || ')', '/dosen/perwalian/' || k.id, null, k.submitted_at
from public.krs k join public.profiles pr on pr.id = k.student_id
where k.status = 'submitted' and pr.advisor_id = '00000000-0000-4000-8000-0000000000d1';

insert into public.notifications (user_id, type, title, body, link, read_at, created_at)
select '00000000-0000-4000-8000-000000002401', 'krs_reviewed', 'KRS Anda disetujui', null, '/mahasiswa/krs',
       k.reviewed_at + interval '1 hour', k.reviewed_at
from public.krs k
where k.student_id = '00000000-0000-4000-8000-000000002401'
  and k.period_id = (select id from public.academic_periods where code = '20261');

insert into public.notifications (user_id, type, title, body, link, read_at, created_at)
select '00000000-0000-4000-8000-000000002401',
       case when a.meeting_number = 3 then 'assignment_graded' else 'assignment_new' end,
       case when a.meeting_number = 3 then 'Tugas dinilai: ' || a.title else 'Tugas baru: ' || a.title end,
       c.name, '/mahasiswa/tugas/' || a.id, null,
       case when a.meeting_number = 3 then a.due_at + interval '6 days' else a.created_at end
from public.assignments a
join public.course_classes cc on cc.id = a.class_id
join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
where a.meeting_number in (3, 13);

-- ---------------------------------------------------------------------
-- 11b. Fase 7 — kalender akademik, kuis contoh, forum diskusi (demo)
-- ---------------------------------------------------------------------
insert into public.calendar_events (title, description, category, starts_on, ends_on, created_by) values
  ('Perkuliahan semester ganjil dimulai', 'Pertemuan 1 seluruh kelas.', 'akademik', '2026-09-07', '2026-09-07', '00000000-0000-4000-8000-0000000000a1'),
  ('Ujian Tengah Semester (UTS)', 'Jadwal per kelas diumumkan dosen.', 'ujian', '2026-10-26', '2026-11-06', '00000000-0000-4000-8000-0000000000a1'),
  ('Libur Natal', '', 'libur', '2026-12-25', '2026-12-25', '00000000-0000-4000-8000-0000000000a1'),
  ('Libur Tahun Baru', '', 'libur', '2027-01-01', '2027-01-01', '00000000-0000-4000-8000-0000000000a1'),
  ('Ujian Akhir Semester (UAS)', 'Jadwal per kelas diumumkan dosen.', 'ujian', '2027-01-11', '2027-01-22', '00000000-0000-4000-8000-0000000000a1'),
  ('Batas input nilai akhir', 'Dosen memfinalisasi nilai di gradebook.', 'akademik', '2027-01-29', '2027-01-29', '00000000-0000-4000-8000-0000000000a1'),
  ('Pengisian KRS semester genap', 'KRS diajukan ke dosen wali.', 'akademik', '2027-02-01', '2027-02-12', '00000000-0000-4000-8000-0000000000a1');

-- Kuis contoh PIF505 A: terbuka 14 hari agar bisa dicoba di demo.
with cls as (
  select cc.id from public.course_classes cc
  join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
  join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
  where cc.class_name = 'A'
), q as (
  insert into public.quizzes (class_id, kind, title, description, opens_at, closes_at, duration_minutes,
                              shuffle_questions, show_score, is_published, created_by)
  select id, 'kuis', 'Kuis 2: Standar e-learning',
         'Lima soal tentang SCORM, LTI, dan desain LMS. Kerjakan mandiri; jawaban tersimpan otomatis.',
         now() - interval '1 hour', now() + interval '14 days', 20, true, true, true,
         '00000000-0000-4000-8000-0000000000d1'
  from cls
  returning id
), qs as (
  insert into public.quiz_questions (quiz_id, position, kind, prompt, options, points)
  select q.id, v.pos, v.kind::public.question_kind, v.prompt, v.options, v.points
  from q, (values
    (1, 'mcq', 'Standar yang dipakai untuk mengemas materi agar bisa diputar di berbagai LMS adalah…',
        array['SCORM', 'SMTP', 'OAuth', 'WebRTC'], 2),
    (2, 'mcq', 'LTI (Learning Tools Interoperability) terutama digunakan untuk…',
        array['Menyimpan nilai di spreadsheet', 'Menyambungkan alat eksternal ke LMS secara aman', 'Mengompres video kuliah', 'Membuat jadwal ruang'], 2),
    (3, 'true_false', 'xAPI dapat merekam aktivitas belajar di luar LMS, misalnya aplikasi seluler.',
        array['Benar', 'Salah'], 2),
    (4, 'true_false', 'Moodle adalah LMS berbayar yang tidak bisa dipasang sendiri.',
        array['Benar', 'Salah'], 2),
    (5, 'essay', 'Jelaskan satu fitur LMS yang menurutmu paling membantu mahasiswa belajar mandiri, beserta alasannya.',
        array[]::text[], 6)
  ) as v(pos, kind, prompt, options, points)
  returning id, position
)
insert into public.quiz_answer_keys (question_id, correct_index)
select id, case position when 1 then 0 when 2 then 1 when 3 then 0 when 4 then 1 end
from qs where position <= 4;

-- UTS draf (belum terbit) untuk contoh di sisi dosen.
insert into public.quizzes (class_id, kind, title, description, opens_at, closes_at, duration_minutes, created_by)
select cc.id, 'uts', 'UTS E-Learning dan LMS', 'Draf — soal belum lengkap.',
       now() + interval '20 days', now() + interval '20 days 2 hours', 90, '00000000-0000-4000-8000-0000000000d1'
from public.course_classes cc
join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
where cc.class_name = 'A';

-- Forum: satu pengumuman dosen disematkan + satu pertanyaan mahasiswa yang sudah dijawab.
with cls as (
  select cc.id from public.course_classes cc
  join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
  join public.academic_periods p on p.id = cc.period_id and p.code = '20261'
  where cc.class_name = 'A'
), t1 as (
  insert into public.forum_threads (class_id, author_id, title, body, is_pinned, created_at, last_activity_at)
  select id, '00000000-0000-4000-8000-0000000000d1', 'Aturan diskusi di forum kelas',
         'Gunakan forum ini untuk bertanya seputar materi dan tugas. Sebutkan nomor pertemuan bila relevan, dan saling bantu jawab ya.',
         true, now() - interval '20 days', now() - interval '20 days'
  from cls returning id
), t2 as (
  insert into public.forum_threads (class_id, author_id, title, body, meeting_number, created_at, last_activity_at)
  select id, '00000000-0000-4000-8000-000000002402', 'Format laporan tugas boleh .docx?',
         'Untuk laporan tugas, apakah boleh dikumpulkan dalam .docx atau harus PDF? Tabel saya berantakan kalau dikonversi.',
         8, now() - interval '2 days', now() - interval '2 days'
  from cls returning id
)
insert into public.forum_posts (thread_id, author_id, body, is_answer, created_at)
select t2.id, v.author::uuid, v.body, v.ans, now() - v.ago
from t2, (values
  ('00000000-0000-4000-8000-0000000000d1', 'Tetap PDF ya, supaya tampilannya sama di semua perangkat. Coba Export → PDF langsung dari Word, jangan Print to PDF.', true, interval '1 day 20 hours'),
  ('00000000-0000-4000-8000-000000002403', 'Cara dari Bapak berhasil, tabelnya rapi. Terima kasih!', false, interval '1 day 18 hours')
) as v(author, body, ans, ago);

-- ---------------------------------------------------------------------
-- 11b. Fitur v2: data pribadi (FIKTIF), legalisir, jadwal perwalian
-- ---------------------------------------------------------------------
-- NIK fiktif deterministik (3374 = kode wilayah contoh) — hanya untuk mahasiswa seed bawaan
insert into public.profile_private (user_id, nik, religion, gender, birth_place, birth_date)
select s.id,
       '3374' || lpad((abs(hashtext(s.nim)) % 100000000)::text, 8, '0') || right(s.nim, 4),
       (array['Islam', 'Islam', 'Islam', 'Kristen', 'Katolik', 'Hindu'])[1 + abs(hashtext(s.nim || 'agama')) % 6],
       case when s.name ~* '^(Anisa|Salsabila|Nadia|Intan|Citra|Farah|Hana|Jihan|Laras)' then 'P' else 'L' end,
       (array['Semarang', 'Salatiga', 'Kendal', 'Demak', 'Ungaran', 'Kudus'])[1 + abs(hashtext(s.nim || 'kota')) % 6],
       make_date(s.entry_year - 18, 1 + abs(hashtext(s.nim || 'bln')) % 12, 1 + abs(hashtext(s.nim || 'tgl')) % 28)
from _students s
where s.email not in ('abdulhafidz0987@nexora.ac.id', 'muchammad.nur02@nexora.ac.id', 'galuhtirtakencana1203@nexora.ac.id');

insert into public.transcript_requests (student_id, copies, purpose, status, admin_note, processed_by, created_at)
values
  ('00000000-0000-4000-8000-000000002401', 3, 'Pendaftaran beasiswa', 'siap',
   'Dapat diambil di loket BAAK pada jam layanan.', '00000000-0000-4000-8000-0000000000a1', now() - interval '6 days'),
  ('00000000-0000-4000-8000-000000002403', 2, 'Lamaran magang', 'diajukan', null, null, now() - interval '1 day');

insert into public.advising_sessions (advisor_id, student_id, starts_at, duration_minutes, location, note)
values
  ('00000000-0000-4000-8000-0000000000d1', null,
   (date_trunc('day', now() at time zone 'Asia/Jakarta') + interval '3 days 13 hours') at time zone 'Asia/Jakarta', 60,
   'Ruang Dosen Informatika, Gedung B', 'Perwalian bersama: evaluasi KRS semester ganjil.');

-- ---------------------------------------------------------------------
-- 11c. Fitur v3: EDOM (skor deterministik, anonim di tampilan)
-- ---------------------------------------------------------------------
-- Periode aktif sedang membuka EDOM; mahasiswa demo (Julian) belum mengisi.
update public.academic_periods set edom_open = true where code = '20261';

create temp table _edom_resp as
select e.class_id, e.student_id, cc.period_id,
       -- "watak" kelas: rata-rata dasar 3,6–4,6 per kelas
       3.6 + (abs(hashtext(e.class_id::text || 'edom')) % 11) / 10.0 as base
from public.enrollments e
join public.course_classes cc on cc.id = e.class_id
join public.academic_periods p on p.id = cc.period_id
join _students s on s.id = e.student_id
where (p.code = '20252' and abs(hashtext(e.id::text || 'isi')) % 10 < 9)
   or (p.code = '20261' and abs(hashtext(e.id::text || 'isi')) % 10 < 6
       and s.id <> '00000000-0000-4000-8000-000000002401'
       and s.email not in ('abdulhafidz0987@nexora.ac.id', 'muchammad.nur02@nexora.ac.id', 'galuhtirtakencana1203@nexora.ac.id'));

insert into public.edom_responses (class_id, student_id, comment, submitted_at)
select r.class_id, r.student_id,
       case abs(hashtext(r.student_id::text || r.class_id::text || 'kom')) % 9
         when 0 then 'Penjelasan materinya jelas dan contohnya relevan dengan dunia kerja.'
         when 1 then 'Mohon nilai tugas dikembalikan lebih cepat supaya bisa evaluasi diri.'
         when 2 then 'Studi kasusnya menarik, diskusi kelompok sangat membantu.'
         when 3 then 'Kadang perkuliahan dimulai terlambat, semoga ke depan lebih tepat waktu.'
         when 4 then 'Slide sebaiknya dibagikan sebelum kelas dimulai.'
       end,
       case when p.code = '20252' then (p.end_date - 10)::timestamptz
            else now() - (abs(hashtext(r.student_id::text || r.class_id::text)) % 72) * interval '1 hour' end
from _edom_resp r
join public.academic_periods p on p.id = r.period_id;

insert into public.edom_answers (response_id, question_id, score)
select er.id, q.id,
       greatest(1, least(5, round(r.base + ((abs(hashtext(er.id::text || q.id::text)) % 5) - 2) * 0.55)))::smallint
from public.edom_responses er
join _edom_resp r on r.class_id = er.class_id and r.student_id = er.student_id
cross join public.edom_questions q
where q.active;

-- ---------------------------------------------------------------------
-- 12. Bersihkan helper
-- ---------------------------------------------------------------------
drop function public._seed_user(uuid, text, jsonb);
drop function public._seed_score(text, numeric, numeric);
drop function public._seed_syllabus(text[]);
drop table if exists _students, _cohort_plan, _active_krs, _refs, _edom_resp;
