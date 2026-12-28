-- =====================================================================
-- Ivet Academic — Skema Database Supabase (PostgreSQL 17)
-- Sumber kebenaran skema (PRD.md §6). Migration awal:
--   supabase/migrations/20261225000000_init_schema.sql (salinan file ini)
-- Perubahan berikutnya: buat migration BARU, lalu perbarui file ini sebagai snapshot.
-- =====================================================================

-- =====================================================================
-- 0. EXTENSIONS & ENUMS
-- =====================================================================
create extension if not exists pgcrypto with schema extensions;

create type public.user_role         as enum ('mahasiswa', 'dosen', 'admin');
create type public.semester_type     as enum ('ganjil', 'genap', 'pendek');
create type public.day_of_week       as enum ('senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu');
create type public.krs_status        as enum ('draft', 'submitted', 'approved', 'rejected');
create type public.enrollment_status as enum ('active', 'dropped', 'completed');
create type public.material_type     as enum ('pdf', 'ppt', 'doc', 'video', 'link', 'other');
create type public.submission_status as enum ('submitted', 'late', 'graded');
create type public.attendance_status as enum ('hadir', 'izin', 'sakit', 'alpha');
create type public.attendance_method as enum ('token', 'qr', 'manual', 'auto');

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- =====================================================================
-- 1. MASTER DATA
-- =====================================================================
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
create index on public.study_programs (faculty_id);

create table public.profiles (
  id                uuid primary key references auth.users(id) on delete cascade,
  role              public.user_role not null default 'mahasiswa',
  full_name         text not null check (char_length(full_name) between 2 and 120),
  email             text not null unique,
  nim               text unique,
  nidn              text unique,
  phone             text check (phone is null or phone ~ '^\+?[0-9 -]{8,20}$'),
  avatar_url        text,
  study_program_id  uuid references public.study_programs(id) on delete set null,
  advisor_id        uuid references public.profiles(id) on delete set null,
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
  code          text not null unique,
  academic_year text not null,
  semester      public.semester_type not null,
  name          text not null,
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
  code                  text not null unique,
  name                  text not null,
  credits               smallint not null check (credits between 1 and 6),
  recommended_semester  smallint check (recommended_semester between 1 and 8),
  description           text,
  syllabus              jsonb not null default '[]'::jsonb,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create index on public.courses (study_program_id, recommended_semester);
create trigger trg_courses_updated before update on public.courses
  for each row execute function public.set_updated_at();

create table public.course_classes (
  id                 uuid primary key default gen_random_uuid(),
  course_id          uuid not null references public.courses(id) on delete restrict,
  period_id          uuid not null references public.academic_periods(id) on delete restrict,
  lecturer_id        uuid not null references public.profiles(id) on delete restrict,
  class_name         text not null,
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
  check (weight_assignment >= 0 and weight_mid >= 0 and weight_final >= 0 and weight_attendance >= 0),
  check (weight_assignment + weight_mid + weight_final + weight_attendance = 100)
);
create index on public.course_classes (period_id, day);
create index on public.course_classes (lecturer_id);
create index on public.course_classes (course_id);
create trigger trg_classes_updated before update on public.course_classes
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 2. KRS & ENROLLMENT
-- =====================================================================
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
create index on public.enrollments (krs_id);

-- =====================================================================
-- 3. LMS: MATERI, PENGUMUMAN, TUGAS, SUBMISSION
-- =====================================================================
create table public.materials (
  id              uuid primary key default gen_random_uuid(),
  class_id        uuid not null references public.course_classes(id) on delete cascade,
  meeting_number  smallint not null check (meeting_number between 1 and 16),
  title           text not null check (char_length(title) between 3 and 200),
  description     text,
  type            public.material_type not null,
  storage_path    text,
  external_url    text check (external_url is null or external_url ~ '^https?://'),
  file_name       text,
  file_size       bigint check (file_size is null or (file_size > 0 and file_size <= 52428800)),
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
  class_id      uuid references public.course_classes(id) on delete cascade,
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
  weight              numeric(5,2) not null default 1 check (weight > 0),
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
  storage_path   text not null,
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

-- =====================================================================
-- 4. NILAI
-- =====================================================================
create table public.grades (
  id                  uuid primary key default gen_random_uuid(),
  enrollment_id       uuid not null unique references public.enrollments(id) on delete cascade,
  assignment_score    numeric(5,2) check (assignment_score between 0 and 100),
  assignment_override boolean not null default false,
  mid_score           numeric(5,2) check (mid_score between 0 and 100),
  final_score         numeric(5,2) check (final_score between 0 and 100),
  attendance_score    numeric(5,2) check (attendance_score between 0 and 100),
  total_score         numeric(5,2),
  letter              text check (letter in ('A', 'AB', 'B', 'BC', 'C', 'D', 'E')),
  grade_point         numeric(3,2) check (grade_point between 0 and 4),
  is_finalized        boolean not null default false,
  finalized_at        timestamptz,
  updated_by          uuid references public.profiles(id) on delete set null,
  updated_at          timestamptz not null default now()
);

-- =====================================================================
-- 5. ABSENSI
-- =====================================================================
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
create trigger trg_attendance_records_updated before update on public.attendance_records
  for each row execute function public.set_updated_at();

create table public.attendance_attempts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  success     boolean not null,
  created_at  timestamptz not null default now()
);
create index on public.attendance_attempts (user_id, created_at desc);

-- =====================================================================
-- 6. NOTIFIKASI & AUDIT
-- =====================================================================
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  type        text not null,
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
  action      text not null,
  entity      text not null,
  entity_id   uuid,
  payload     jsonb,
  created_at  timestamptz not null default now()
);
create index on public.audit_logs (entity, entity_id);

-- =====================================================================
-- 7. HELPER RBAC (dipakai RLS) — security definer, search_path kosong
-- =====================================================================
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

create or replace function public.is_lecturer_of_student(p_student_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.enrollments e
                 join public.course_classes cc on cc.id = e.class_id
                 where e.student_id = p_student_id and cc.lecturer_id = (select auth.uid()))
$$;

-- =====================================================================
-- 8. TRIGGER BISNIS
-- =====================================================================

-- 8.1 Profil otomatis saat user auth dibuat (metadata diisi Admin API / seed)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, role, nim, nidn, study_program_id, advisor_id,
                               entry_year, current_semester)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'mahasiswa'),
    nullif(new.raw_user_meta_data->>'nim', ''),
    nullif(new.raw_user_meta_data->>'nidn', ''),
    nullif(new.raw_user_meta_data->>'study_program_id', '')::uuid,
    nullif(new.raw_user_meta_data->>'advisor_id', '')::uuid,
    nullif(new.raw_user_meta_data->>'entry_year', '')::smallint,
    nullif(new.raw_user_meta_data->>'current_semester', '')::smallint
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8.2 Field sensitif profil hanya diubah admin (BUKAN security definer: current_user = pemanggil)
create or replace function public.protect_profile_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') or public.is_admin() then
    return new;
  end if;
  if (new.role, new.nim, new.nidn, new.advisor_id, new.study_program_id, new.email,
      new.entry_year, new.current_semester, new.full_name)
     is distinct from
     (old.role, old.nim, old.nidn, old.advisor_id, old.study_program_id, old.email,
      old.entry_year, old.current_semester, old.full_name) then
    raise exception 'Field ini hanya dapat diubah oleh Admin Akademik' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger trg_protect_profile before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 8.3 Dosen hanya boleh mengubah bobot komponen nilai pada kelasnya
create or replace function public.protect_class_fields()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user in ('postgres', 'service_role', 'supabase_admin') or public.is_admin() then
    return new;
  end if;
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

-- 8.4 Konversi nilai huruf — SESUAIKAN dengan Peraturan Akademik Unisvet (PRD §8 #1)
create or replace function public.grade_letter(p_score numeric, out letter text, out point numeric)
language sql immutable set search_path = '' as $$
  select
    case
      when p_score is null then null
      when p_score >= 85 then 'A'  when p_score >= 75 then 'AB'
      when p_score >= 65 then 'B'  when p_score >= 60 then 'BC'
      when p_score >= 55 then 'C'  when p_score >= 40 then 'D' else 'E'
    end,
    case
      when p_score is null then null
      when p_score >= 85 then 4.00 when p_score >= 75 then 3.50
      when p_score >= 65 then 3.00 when p_score >= 60 then 2.50
      when p_score >= 55 then 2.00 when p_score >= 40 then 1.00 else 0.00
    end
$$;

-- 8.5 Hitung nilai akhir otomatis
create or replace function public.compute_grade()
returns trigger language plpgsql set search_path = '' as $$
declare c public.course_classes;
begin
  if tg_op = 'UPDATE' and old.is_finalized
     and current_user not in ('postgres', 'service_role', 'supabase_admin')
     and not public.is_admin() then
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
    new.total_score := null;
    new.letter := null;
    new.grade_point := null;
  end if;
  if new.is_finalized and new.total_score is null then
    raise exception 'Nilai UTS dan UAS wajib diisi sebelum finalisasi' using errcode = 'P0001';
  end if;
  if new.is_finalized and (tg_op = 'INSERT' or not old.is_finalized) then
    new.finalized_at := coalesce(new.finalized_at, now());
  end if;
  new.updated_by := coalesce((select auth.uid()), new.updated_by);
  new.updated_at := now();
  return new;
end $$;
create trigger trg_compute_grade before insert or update on public.grades
  for each row execute function public.compute_grade();

-- 8.6 Status submission otomatis & proteksi field nilai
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
    new.student_id := (select auth.uid());
    new.score := null;
    new.feedback := null;
    new.graded_by := null;
    new.graded_at := null;
    new.submitted_at := now();
    new.status := case when now() > a.due_at then 'late' else 'submitted' end;
    if tg_op = 'UPDATE' then new.attempt := old.attempt + 1; end if;
  elsif tg_op = 'UPDATE' and public.is_class_lecturer(a.class_id) then
    -- Dosen hanya boleh mengubah skor & feedback
    new.storage_path := old.storage_path;  new.file_name := old.file_name;
    new.file_size := old.file_size;        new.mime_type := old.mime_type;
    new.submitted_at := old.submitted_at;  new.student_id := old.student_id;
    new.attempt := old.attempt;            new.note := old.note;
    if new.score is not null then
      if new.score < 0 or new.score > a.max_score then
        raise exception 'Skor harus antara 0 dan %', a.max_score using errcode = '22003';
      end if;
      new.status := 'graded';
      if new.score is distinct from old.score then
        new.graded_by := (select auth.uid());
        new.graded_at := now();
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger trg_submission before insert or update on public.submissions
  for each row execute function public.handle_submission();

-- 8.7 Rata-rata tugas → grades.assignment_score (bila tidak di-override / belum final)
--     Dihitung dari tugas yang sudah dinilai, atau lewat deadline tanpa pengumpulan (= 0).
create or replace function public.recompute_assignment_score(p_class_id uuid, p_student_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_avg numeric;
begin
  select round(sum(coalesce(s.score, 0) / a.max_score * 100 * a.weight) / nullif(sum(a.weight), 0), 2)
    into v_avg
  from public.assignments a
  left join public.submissions s on s.assignment_id = a.id and s.student_id = p_student_id
  where a.class_id = p_class_id and a.is_published
    and (s.status = 'graded' or (s.id is null and a.due_at < now()));
  update public.grades g set assignment_score = v_avg
  from public.enrollments e
  where g.enrollment_id = e.id and e.class_id = p_class_id and e.student_id = p_student_id
    and not g.assignment_override and not g.is_finalized;
end $$;

create or replace function public.trg_recompute_assignment_score()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.recompute_assignment_score(
    (select class_id from public.assignments where id = new.assignment_id), new.student_id);
  return null;
end $$;
create trigger trg_recompute_assignment after insert or update of score, status on public.submissions
  for each row execute function public.trg_recompute_assignment_score();

-- 8.8 Notifikasi saat tugas dinilai / tugas baru / pengumuman kelas
create or replace function public.notify_submission_graded()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'graded' and (tg_op = 'INSERT' or old.status is distinct from 'graded'
                                or old.score is distinct from new.score) then
    insert into public.notifications (user_id, type, title, body, link)
    select new.student_id, 'assignment_graded', 'Tugas dinilai: ' || a.title,
           'Skor ' || new.score || ' / ' || a.max_score, '/mahasiswa/tugas/' || a.id
    from public.assignments a where a.id = new.assignment_id;
  end if;
  return null;
end $$;
create trigger trg_notify_graded after update of score on public.submissions
  for each row execute function public.notify_submission_graded();

create or replace function public.notify_assignment_published()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    insert into public.notifications (user_id, type, title, body, link)
    select e.student_id, 'assignment_new', 'Tugas baru: ' || new.title,
           c.name, '/mahasiswa/tugas/' || new.id
    from public.enrollments e
    join public.course_classes cc on cc.id = e.class_id
    join public.courses c on c.id = cc.course_id
    where e.class_id = new.class_id and e.status = 'active';
  end if;
  return null;
end $$;
create trigger trg_notify_assignment after insert or update of is_published on public.assignments
  for each row execute function public.notify_assignment_published();

create or replace function public.notify_class_announcement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.class_id is not null then
    insert into public.notifications (user_id, type, title, body, link)
    select e.student_id, 'announcement', new.title, left(new.body, 140),
           '/mahasiswa/perkuliahan/' || new.class_id
    from public.enrollments e where e.class_id = new.class_id and e.status = 'active';
  end if;
  return null;
end $$;
create trigger trg_notify_announcement after insert on public.announcements
  for each row execute function public.notify_class_announcement();

-- =====================================================================
-- 9. VIEW AKADEMIK (IPS & IPK) — security_invoker: tunduk pada RLS
-- =====================================================================
create view public.v_student_semester_gpa with (security_invoker = true) as
select e.student_id, ap.id as period_id, ap.code as period_code, ap.academic_year, ap.semester, ap.name as period_name,
       sum(c.credits)::int as credits,
       round(sum(g.grade_point * c.credits) / nullif(sum(c.credits), 0), 2) as ips
from public.grades g
join public.enrollments e on e.id = g.enrollment_id
join public.course_classes cc on cc.id = e.class_id
join public.courses c on c.id = cc.course_id
join public.academic_periods ap on ap.id = cc.period_id
where g.is_finalized
group by e.student_id, ap.id, ap.code, ap.academic_year, ap.semester, ap.name;

create view public.v_student_cumulative_gpa with (security_invoker = true) as
with best as (
  select distinct on (e.student_id, cc.course_id) e.student_id, c.credits, g.grade_point
  from public.grades g
  join public.enrollments e on e.id = g.enrollment_id
  join public.course_classes cc on cc.id = e.class_id
  join public.courses c on c.id = cc.course_id
  where g.is_finalized
  order by e.student_id, cc.course_id, g.grade_point desc
)
select student_id,
       coalesce(sum(credits) filter (where grade_point >= 1), 0)::int as credits_passed,
       sum(credits)::int as credits_taken,
       round(sum(grade_point * credits) / nullif(sum(credits), 0), 2) as ipk
from best group by student_id;

-- =====================================================================
-- 10. RPC
-- =====================================================================

-- 10.1 Batas SKS berdasar IPS terakhir (SESUAIKAN aturan Unisvet)
create or replace function public.get_max_credits(p_student_id uuid)
returns smallint language sql stable security definer set search_path = '' as $$
  select case
    when ips is null then 20 when ips >= 3.00 then 24
    when ips >= 2.50 then 21 when ips >= 2.00 then 18 else 15 end::smallint
  from (select (select v.ips from public.v_student_semester_gpa v
                where v.student_id = p_student_id
                order by v.period_code desc limit 1) as ips) t
$$;

-- 10.2 Ambil/buat KRS mahasiswa untuk periode aktif (satu-satunya cara membuat KRS)
create or replace function public.ensure_krs()
returns public.krs language plpgsql security definer set search_path = '' as $$
declare k public.krs; p public.academic_periods; v_uid uuid := (select auth.uid());
begin
  if public.get_my_role() is distinct from 'mahasiswa' then
    raise exception 'Hanya mahasiswa yang dapat mengisi KRS' using errcode = '42501';
  end if;
  select * into p from public.academic_periods where is_active;
  if not found then raise exception 'Belum ada periode akademik aktif' using errcode = 'P0002'; end if;
  select * into k from public.krs where student_id = v_uid and period_id = p.id;
  if found then return k; end if;
  if now() not between p.krs_open_at and p.krs_close_at then
    raise exception 'Masa pengisian KRS ditutup' using errcode = 'P0001';
  end if;
  insert into public.krs (student_id, period_id, max_credits)
  values (v_uid, p.id, public.get_max_credits(v_uid))
  returning * into k;
  return k;
end $$;

-- 10.3 Validasi KRS → array pesan (kosong = valid)
create or replace function public.validate_krs(p_krs_id uuid)
returns text[] language plpgsql stable security definer set search_path = '' as $$
declare errs text[] := '{}'; k public.krs; v_total int; r record;
begin
  select * into k from public.krs where id = p_krs_id;
  if not found then raise exception 'KRS tidak ditemukan' using errcode = 'P0002'; end if;
  if k.student_id <> (select auth.uid()) and not public.is_advisor_of(k.student_id) and not public.is_admin() then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  select coalesce(sum(c.credits), 0) into v_total
  from public.krs_items i
  join public.course_classes cc on cc.id = i.class_id
  join public.courses c on c.id = cc.course_id
  where i.krs_id = p_krs_id;
  if v_total = 0 then errs := errs || 'KRS masih kosong'::text; end if;
  if v_total > k.max_credits then
    errs := errs || format('Total SKS %s melebihi batas %s SKS', v_total, k.max_credits);
  end if;
  for r in
    select c1.name as a_name, c2.name as b_name, cc1.day, cc1.course_id = cc2.course_id as same_course
    from public.krs_items i1
    join public.course_classes cc1 on cc1.id = i1.class_id
    join public.courses c1 on c1.id = cc1.course_id
    join public.krs_items i2 on i2.krs_id = i1.krs_id and i2.class_id > i1.class_id
    join public.course_classes cc2 on cc2.id = i2.class_id
    join public.courses c2 on c2.id = cc2.course_id
    where i1.krs_id = p_krs_id
      and (cc1.course_id = cc2.course_id
           or (cc1.day = cc2.day and cc1.start_time < cc2.end_time and cc2.start_time < cc1.end_time))
  loop
    errs := errs || case
      when r.same_course then format('%s diambil lebih dari satu kelas', r.a_name)
      else format('Bentrok jadwal hari %s: %s dan %s', initcap(r.day::text), r.a_name, r.b_name)
    end;
  end loop;
  for r in
    select c.name from public.krs_items i
    join public.course_classes cc on cc.id = i.class_id
    join public.courses c on c.id = cc.course_id
    where i.krs_id = p_krs_id
      and (select count(*) from public.enrollments e
           where e.class_id = cc.id and e.status = 'active' and e.student_id <> k.student_id) >= cc.capacity
  loop
    errs := errs || format('Kuota kelas %s penuh', r.name);
  end loop;
  return errs;
end $$;

-- 10.4 Ajukan KRS ke Dosen Wali
create or replace function public.submit_krs(p_krs_id uuid)
returns public.krs language plpgsql security definer set search_path = '' as $$
declare k public.krs; p public.academic_periods; errs text[]; v_advisor uuid;
begin
  select * into k from public.krs where id = p_krs_id and student_id = (select auth.uid()) for update;
  if not found then raise exception 'KRS tidak ditemukan' using errcode = 'P0002'; end if;
  if k.status not in ('draft', 'rejected') then
    raise exception 'KRS sudah diajukan' using errcode = 'P0001';
  end if;
  select * into p from public.academic_periods where id = k.period_id;
  if now() not between p.krs_open_at and p.krs_close_at then
    raise exception 'Masa pengisian KRS ditutup' using errcode = 'P0001';
  end if;
  errs := public.validate_krs(p_krs_id);
  if coalesce(array_length(errs, 1), 0) > 0 then
    raise exception '%', array_to_string(errs, '; ') using errcode = 'P0001';
  end if;
  update public.krs set
    status = 'submitted', submitted_at = now(), review_note = null, reviewed_at = null, reviewed_by = null,
    total_credits = (select coalesce(sum(c.credits), 0) from public.krs_items i
                     join public.course_classes cc on cc.id = i.class_id
                     join public.courses c on c.id = cc.course_id
                     where i.krs_id = p_krs_id)
  where id = p_krs_id returning * into k;
  select advisor_id into v_advisor from public.profiles where id = k.student_id;
  if v_advisor is not null then
    insert into public.notifications (user_id, type, title, body, link)
    select v_advisor, 'krs_submitted', 'Pengajuan KRS baru', pr.full_name || ' (' || coalesce(pr.nim, '-') || ')',
           '/dosen/perwalian/' || k.id
    from public.profiles pr where pr.id = k.student_id;
  end if;
  return k;
end $$;

-- 10.5 Review KRS oleh Dosen Wali (approve → enrollments + grades)
create or replace function public.review_krs(p_krs_id uuid, p_approve boolean, p_note text default null)
returns public.krs language plpgsql security definer set search_path = '' as $$
declare k public.krs; v_full text;
begin
  select * into k from public.krs where id = p_krs_id for update;
  if not found or not (public.is_advisor_of(k.student_id) or public.is_admin()) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if k.status <> 'submitted' then
    raise exception 'KRS tidak dalam status diajukan' using errcode = 'P0001';
  end if;
  if not p_approve and coalesce(char_length(trim(p_note)), 0) < 10 then
    raise exception 'Catatan penolakan minimal 10 karakter' using errcode = 'P0001';
  end if;
  if p_approve then
    -- validasi ulang kuota dalam transaksi (cegah race condition)
    perform 1 from public.course_classes cc
      join public.krs_items i on i.class_id = cc.id and i.krs_id = k.id
      for update of cc;
    select string_agg(c.name, ', ') into v_full
    from public.krs_items i
    join public.course_classes cc on cc.id = i.class_id
    join public.courses c on c.id = cc.course_id
    where i.krs_id = k.id
      and (select count(*) from public.enrollments e
           where e.class_id = cc.id and e.status = 'active' and e.student_id <> k.student_id) >= cc.capacity;
    if v_full is not null then
      raise exception 'Kuota kelas penuh: %', v_full using errcode = 'P0001';
    end if;
  end if;
  update public.krs set
    status = case when p_approve then 'approved' else 'rejected' end::public.krs_status,
    reviewed_by = (select auth.uid()), reviewed_at = now(), review_note = nullif(trim(p_note), '')
  where id = p_krs_id returning * into k;
  if p_approve then
    insert into public.enrollments (student_id, class_id, krs_id)
      select k.student_id, i.class_id, k.id from public.krs_items i where i.krs_id = k.id
      on conflict (student_id, class_id) do update set status = 'active', krs_id = excluded.krs_id;
    insert into public.grades (enrollment_id)
      select e.id from public.enrollments e where e.krs_id = k.id
      on conflict (enrollment_id) do nothing;
  end if;
  insert into public.notifications (user_id, type, title, body, link)
  values (k.student_id, 'krs_reviewed',
          case when p_approve then 'KRS Anda disetujui' else 'KRS Anda perlu direvisi' end,
          k.review_note, '/mahasiswa/krs');
  insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
  values ((select auth.uid()), case when p_approve then 'krs.approve' else 'krs.reject' end, 'krs', k.id,
          jsonb_build_object('note', k.review_note));
  return k;
end $$;

-- 10.6 Ketersediaan kuota kelas pada suatu periode (untuk halaman KRS)
create or replace function public.get_class_availability(p_period_id uuid)
returns table (class_id uuid, enrolled int, capacity int)
language sql stable security definer set search_path = '' as $$
  select cc.id, count(e.id)::int, cc.capacity::int
  from public.course_classes cc
  left join public.enrollments e on e.class_id = cc.id and e.status = 'active'
  where cc.period_id = p_period_id and (select auth.uid()) is not null
  group by cc.id
$$;

-- 10.7 Token absensi acak 6 karakter (tanpa 0/O/1/I), unik di antara sesi terbuka
create or replace function public.generate_attendance_token()
returns text language plpgsql volatile set search_path = '' as $$
declare chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v_token text; i int;
begin
  loop
    v_token := '';
    for i in 1..6 loop
      v_token := v_token || substr(chars, 1 + (get_byte(extensions.gen_random_bytes(1), 0) % 32), 1);
    end loop;
    exit when not exists (select 1 from public.attendance_sessions
                          where token = v_token and closed_at is null and expires_at > now());
  end loop;
  return v_token;
end $$;

-- 10.8 Buka sesi absensi (atau regenerasi token untuk pertemuan yang sama)
create or replace function public.open_attendance_session(
  p_class_id uuid, p_meeting smallint, p_minutes int default 10, p_topic text default null)
returns public.attendance_sessions language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions; v_is_new boolean;
begin
  if not public.is_class_lecturer(p_class_id) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if p_minutes not between 1 and 120 then raise exception 'Durasi tidak valid' using errcode = '22023'; end if;
  if p_meeting not between 1 and 16 then raise exception 'Pertemuan tidak valid' using errcode = '22023'; end if;
  v_is_new := not exists (select 1 from public.attendance_sessions
                          where class_id = p_class_id and meeting_number = p_meeting);
  insert into public.attendance_sessions (class_id, meeting_number, topic, token, opened_by, opened_at, expires_at)
  values (p_class_id, p_meeting, p_topic, public.generate_attendance_token(), (select auth.uid()),
          now(), now() + make_interval(mins => p_minutes))
  on conflict (class_id, meeting_number) do update
    set token = excluded.token, opened_at = now(), expires_at = excluded.expires_at, closed_at = null,
        topic = coalesce(excluded.topic, public.attendance_sessions.topic)
  returning * into s;
  if v_is_new then
    insert into public.notifications (user_id, type, title, link)
    select e.student_id, 'attendance_open', 'Absensi pertemuan ' || p_meeting || ' dibuka',
           '/mahasiswa/absensi/check-in'
    from public.enrollments e where e.class_id = p_class_id and e.status = 'active';
  end if;
  return s;
end $$;

-- 10.9 Check-in mahasiswa. Mengembalikan jsonb {ok, code, message} (bukan RAISE) agar
--      catatan percobaan gagal tidak ikut ter-rollback (rate limit 5 gagal / 5 menit).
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
  where token = upper(trim(coalesce(p_token, ''))) and closed_at is null
  order by opened_at desc limit 1;
  if not found then v_fail := 'INVALID';
  elsif now() > s.expires_at then v_fail := 'EXPIRED';
  elsif not public.is_enrolled(s.class_id) then v_fail := 'NOT_ENROLLED';
  end if;
  if v_fail is null then
    insert into public.attendance_records (session_id, student_id, status, method, checked_in_at)
    values (s.id, v_uid, 'hadir', p_method, now())
    on conflict (session_id, student_id) do nothing
    returning id into v_rec_id;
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

-- 10.10 Tutup sesi → sisa peserta alpha, perbarui attendance_score
create or replace function public._close_attendance_session(p_session_id uuid, p_actor uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare s public.attendance_sessions;
begin
  select * into s from public.attendance_sessions where id = p_session_id;
  if not found then return; end if;
  update public.attendance_sessions set closed_at = coalesce(closed_at, now()) where id = p_session_id;
  insert into public.attendance_records (session_id, student_id, status, method, updated_by)
    select s.id, e.student_id, 'alpha', 'auto', p_actor
    from public.enrollments e where e.class_id = s.class_id and e.status = 'active'
  on conflict (session_id, student_id) do nothing;
  update public.grades g set attendance_score = sub.pct
  from (
    select e.id as enrollment_id,
           round(100.0 * count(ar.id) filter (where ar.status in ('hadir', 'izin', 'sakit'))
                 / nullif(count(ss.id), 0), 2) as pct
    from public.enrollments e
    join public.attendance_sessions ss on ss.class_id = e.class_id and ss.closed_at is not null
    left join public.attendance_records ar on ar.session_id = ss.id and ar.student_id = e.student_id
    where e.class_id = s.class_id
    group by e.id
  ) sub
  where g.enrollment_id = sub.enrollment_id and not g.is_finalized;
end $$;

create or replace function public.close_attendance_session(p_session_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_class uuid;
begin
  select class_id into v_class from public.attendance_sessions where id = p_session_id;
  if v_class is null or not public.is_class_lecturer(v_class) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  perform public._close_attendance_session(p_session_id, (select auth.uid()));
end $$;

-- dijalankan pg_cron tiap menit
create or replace function public.close_expired_attendance_sessions()
returns int language plpgsql security definer set search_path = '' as $$
declare r record; n int := 0;
begin
  for r in select id from public.attendance_sessions where closed_at is null and expires_at < now() loop
    perform public._close_attendance_session(r.id, null);
    n := n + 1;
  end loop;
  return n;
end $$;

-- 10.11 Sesi absensi terbuka untuk mahasiswa (TANPA token)
create or replace function public.my_open_attendance_sessions()
returns table (session_id uuid, class_id uuid, meeting_number smallint, topic text, expires_at timestamptz,
               already_checked_in boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.class_id, s.meeting_number, s.topic, s.expires_at,
         exists (select 1 from public.attendance_records ar
                 where ar.session_id = s.id and ar.student_id = (select auth.uid()))
  from public.attendance_sessions s
  join public.enrollments e on e.class_id = s.class_id
   and e.student_id = (select auth.uid()) and e.status = 'active'
  where s.closed_at is null and s.expires_at > now()
$$;

-- =====================================================================
-- 11. HAK EKSEKUSI FUNGSI
--     Postgres memberi EXECUTE ke PUBLIC secara default → cabut, lalu beri eksplisit.
-- =====================================================================
revoke execute on all functions in schema public from public, anon;
grant execute on function
  public.get_my_role(), public.is_admin(), public.is_class_lecturer(uuid), public.is_enrolled(uuid),
  public.is_advisor_of(uuid), public.is_lecturer_of_student(uuid), public.grade_letter(numeric),
  public.get_max_credits(uuid), public.ensure_krs(), public.validate_krs(uuid), public.submit_krs(uuid),
  public.review_krs(uuid, boolean, text), public.get_class_availability(uuid),
  public.open_attendance_session(uuid, smallint, int, text),
  public.check_in_attendance(text, public.attendance_method),
  public.close_attendance_session(uuid), public.my_open_attendance_sessions()
to authenticated;
grant execute on all functions in schema public to service_role;
-- Fungsi internal: tidak untuk client
revoke execute on function public._close_attendance_session(uuid, uuid), public.close_expired_attendance_sessions(),
  public.recompute_assignment_score(uuid, uuid), public.generate_attendance_token() from authenticated;

-- Lapisan tambahan: anon tidak menyentuh tabel apa pun
revoke all on all tables in schema public from anon;
-- Notifikasi: user hanya boleh menandai dibaca, tidak mengubah isi
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

-- =====================================================================
-- 12. ROW LEVEL SECURITY
-- =====================================================================
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- 12.1 Master data: semua user login boleh baca, hanya admin menulis
create policy "read_authenticated" on public.faculties        for select to authenticated using (true);
create policy "read_authenticated" on public.study_programs   for select to authenticated using (true);
create policy "read_authenticated" on public.academic_periods for select to authenticated using (true);
create policy "read_authenticated" on public.courses          for select to authenticated using (true);
create policy "read_authenticated" on public.course_classes   for select to authenticated using (true);
create policy "admin_write" on public.faculties        for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_write" on public.study_programs   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_write" on public.academic_periods for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_write" on public.courses          for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin_write" on public.course_classes   for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "lecturer_update_weights" on public.course_classes for update to authenticated
  using (lecturer_id = (select auth.uid())) with check (lecturer_id = (select auth.uid()));

-- 12.2 Profiles
create policy "self_read" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "read_lecturers" on public.profiles for select to authenticated
  using (role = 'dosen');
create policy "lecturer_read_students" on public.profiles for select to authenticated
  using (advisor_id = (select auth.uid()) or public.is_lecturer_of_student(id));
create policy "self_update" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "admin_all" on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 12.3 KRS (dibuat via ensure_krs; status hanya diubah via submit_krs / review_krs)
create policy "student_read_own" on public.krs for select to authenticated
  using (student_id = (select auth.uid()));
create policy "advisor_read" on public.krs for select to authenticated
  using (public.is_advisor_of(student_id));
create policy "admin_read" on public.krs for select to authenticated
  using (public.is_admin());

create policy "items_read" on public.krs_items for select to authenticated using (
  exists (select 1 from public.krs k where k.id = krs_id
          and (k.student_id = (select auth.uid()) or public.is_advisor_of(k.student_id) or public.is_admin())));
create policy "items_insert_editable" on public.krs_items for insert to authenticated with check (
  exists (select 1 from public.krs k
          join public.academic_periods p on p.id = k.period_id
          join public.course_classes cc on cc.id = class_id and cc.period_id = k.period_id
          where k.id = krs_id and k.student_id = (select auth.uid())
            and k.status in ('draft', 'rejected') and now() between p.krs_open_at and p.krs_close_at));
create policy "items_delete_editable" on public.krs_items for delete to authenticated using (
  exists (select 1 from public.krs k
          join public.academic_periods p on p.id = k.period_id
          where k.id = krs_id and k.student_id = (select auth.uid())
            and k.status in ('draft', 'rejected') and now() between p.krs_open_at and p.krs_close_at));

-- 12.4 Enrollments (insert hanya via review_krs)
create policy "read_related" on public.enrollments for select to authenticated using (
  student_id = (select auth.uid()) or public.is_class_lecturer(class_id)
  or public.is_advisor_of(student_id) or public.is_admin());

-- 12.5 Materials
create policy "read_class_members" on public.materials for select to authenticated using (
  public.is_enrolled(class_id) or public.is_class_lecturer(class_id) or public.is_admin());
create policy "lecturer_insert" on public.materials for insert to authenticated
  with check (public.is_class_lecturer(class_id) and uploaded_by = (select auth.uid()));
create policy "lecturer_update" on public.materials for update to authenticated
  using (public.is_class_lecturer(class_id)) with check (public.is_class_lecturer(class_id));
create policy "lecturer_delete" on public.materials for delete to authenticated
  using (public.is_class_lecturer(class_id));

-- 12.6 Announcements
create policy "read_audience" on public.announcements for select to authenticated using (
  (class_id is null and (audience = 'all' or audience = public.get_my_role()::text))
  or (class_id is not null and (public.is_enrolled(class_id) or public.is_class_lecturer(class_id)))
  or public.is_admin());
create policy "lecturer_insert" on public.announcements for insert to authenticated with check (
  class_id is not null and public.is_class_lecturer(class_id) and author_id = (select auth.uid()));
create policy "lecturer_update" on public.announcements for update to authenticated
  using (class_id is not null and public.is_class_lecturer(class_id))
  with check (class_id is not null and public.is_class_lecturer(class_id));
create policy "lecturer_delete" on public.announcements for delete to authenticated
  using (class_id is not null and public.is_class_lecturer(class_id));
create policy "admin_write" on public.announcements for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 12.7 Assignments
create policy "student_read_published" on public.assignments for select to authenticated
  using (is_published and public.is_enrolled(class_id));
create policy "lecturer_read" on public.assignments for select to authenticated
  using (public.is_class_lecturer(class_id) or public.is_admin());
create policy "lecturer_insert" on public.assignments for insert to authenticated
  with check (public.is_class_lecturer(class_id) and created_by = (select auth.uid()));
create policy "lecturer_update" on public.assignments for update to authenticated
  using (public.is_class_lecturer(class_id)) with check (public.is_class_lecturer(class_id));
create policy "lecturer_delete_without_submissions" on public.assignments for delete to authenticated
  using (public.is_class_lecturer(class_id)
         and not exists (select 1 from public.submissions s where s.assignment_id = assignments.id));

-- 12.8 Submissions
create policy "student_read_own" on public.submissions for select to authenticated
  using (student_id = (select auth.uid()));
create policy "student_insert" on public.submissions for insert to authenticated with check (
  student_id = (select auth.uid())
  and exists (select 1 from public.assignments a
              where a.id = assignment_id and a.is_published and public.is_enrolled(a.class_id)));
create policy "student_update_ungraded" on public.submissions for update to authenticated
  using (student_id = (select auth.uid()) and status <> 'graded')
  with check (student_id = (select auth.uid()));
create policy "lecturer_read" on public.submissions for select to authenticated using (
  exists (select 1 from public.assignments a
          where a.id = assignment_id and (public.is_class_lecturer(a.class_id) or public.is_admin())));
create policy "lecturer_grade" on public.submissions for update to authenticated
  using (exists (select 1 from public.assignments a where a.id = assignment_id and public.is_class_lecturer(a.class_id)))
  with check (exists (select 1 from public.assignments a where a.id = assignment_id and public.is_class_lecturer(a.class_id)));

-- 12.9 Grades
create policy "student_read_own" on public.grades for select to authenticated using (
  exists (select 1 from public.enrollments e where e.id = enrollment_id and e.student_id = (select auth.uid())));
create policy "lecturer_read" on public.grades for select to authenticated using (
  exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_class_lecturer(e.class_id)));
create policy "lecturer_update" on public.grades for update to authenticated
  using (exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_class_lecturer(e.class_id)))
  with check (exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_class_lecturer(e.class_id)));
create policy "advisor_read" on public.grades for select to authenticated using (
  exists (select 1 from public.enrollments e where e.id = enrollment_id and public.is_advisor_of(e.student_id)));
create policy "admin_all" on public.grades for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- 12.10 Attendance (mahasiswa TIDAK membaca tabel sesi → token aman; pakai my_open_attendance_sessions)
create policy "lecturer_read" on public.attendance_sessions for select to authenticated
  using (public.is_class_lecturer(class_id) or public.is_admin());
create policy "lecturer_update" on public.attendance_sessions for update to authenticated
  using (public.is_class_lecturer(class_id)) with check (public.is_class_lecturer(class_id));

create policy "student_read_own" on public.attendance_records for select to authenticated
  using (student_id = (select auth.uid()));
create policy "lecturer_read" on public.attendance_records for select to authenticated using (
  exists (select 1 from public.attendance_sessions s
          where s.id = session_id and (public.is_class_lecturer(s.class_id) or public.is_admin())));
create policy "lecturer_upsert" on public.attendance_records for insert to authenticated with check (
  exists (select 1 from public.attendance_sessions s where s.id = session_id and public.is_class_lecturer(s.class_id))
  and method = 'manual' and updated_by = (select auth.uid()));
create policy "lecturer_update" on public.attendance_records for update to authenticated
  using (exists (select 1 from public.attendance_sessions s where s.id = session_id and public.is_class_lecturer(s.class_id)))
  with check (exists (select 1 from public.attendance_sessions s where s.id = session_id and public.is_class_lecturer(s.class_id))
              and method = 'manual' and updated_by = (select auth.uid()));
-- attendance_attempts: tanpa policy (hanya fungsi security definer)

-- 12.11 Notifications
create policy "own_read" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "own_mark_read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- 12.12 Audit logs: hanya admin membaca
create policy "admin_read" on public.audit_logs for select to authenticated
  using (public.is_admin());

-- =====================================================================
-- 13. STORAGE
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp']),
  ('materials', 'materials', false, 52428800, array[
    'application/pdf', 'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('submissions', 'submissions', false, 52428800, array[
    'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword', 'application/zip', 'application/x-zip-compressed',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'])
on conflict (id) do nothing;

-- Path: avatars/{user_id}/avatar.{ext}
create policy "avatars_own_write" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_own_update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars_own_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Path: materials/{class_id}/{meeting}/{uuid}-{filename}
create policy "materials_read" on storage.objects for select to authenticated using (
  bucket_id = 'materials'
  and (public.is_enrolled(((storage.foldername(name))[1])::uuid)
       or public.is_class_lecturer(((storage.foldername(name))[1])::uuid)));
create policy "materials_lecturer_insert" on storage.objects for insert to authenticated with check (
  bucket_id = 'materials' and public.is_class_lecturer(((storage.foldername(name))[1])::uuid));
create policy "materials_lecturer_delete" on storage.objects for delete to authenticated using (
  bucket_id = 'materials' and public.is_class_lecturer(((storage.foldername(name))[1])::uuid));

-- Path: submissions/{assignment_id}/{student_id}/{timestamp}-{filename}
create policy "submissions_student_read" on storage.objects for select to authenticated using (
  bucket_id = 'submissions' and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "submissions_student_insert" on storage.objects for insert to authenticated with check (
  bucket_id = 'submissions' and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (select 1 from public.assignments a
              where a.id = ((storage.foldername(name))[1])::uuid
                and a.is_published and public.is_enrolled(a.class_id)));
create policy "submissions_student_delete" on storage.objects for delete to authenticated using (
  bucket_id = 'submissions' and (storage.foldername(name))[2] = (select auth.uid())::text
  and not exists (select 1 from public.submissions s
                  where s.storage_path = name and s.status = 'graded'));
create policy "submissions_lecturer_read" on storage.objects for select to authenticated using (
  bucket_id = 'submissions'
  and exists (select 1 from public.assignments a
              where a.id = ((storage.foldername(name))[1])::uuid and public.is_class_lecturer(a.class_id)));

-- =====================================================================
-- 14. REALTIME & PG_CRON
-- =====================================================================
alter publication supabase_realtime add table public.notifications, public.attendance_records, public.krs;

do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('close-expired-attendance', '* * * * *',
                        'select public.close_expired_attendance_sessions()');
exception when others then
  raise notice 'pg_cron tidak tersedia (%): sesi kedaluwarsa ditutup saat dosen menutup sesi.', sqlerrm;
end $$;
