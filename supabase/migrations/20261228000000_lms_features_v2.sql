-- =====================================================================
-- Fitur lanjutan v2 (desain Pen.dev): data pribadi, preferensi notifikasi,
-- status baca pengumuman, legalisir transkrip, jadwal perwalian,
-- sesi login, pemantauan fokus kuis. Semua tabel ber-RLS.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Data pribadi — tabel terpisah dari profiles agar dosen (yang boleh
--    membaca profiles mahasiswanya) TIDAK bisa membaca NIK dsb.
--    Baca: pemilik + admin. Tulis: admin saja (BAAK).
-- ---------------------------------------------------------------------
create table public.profile_private (
  user_id     uuid primary key references public.profiles(id) on delete cascade,
  nik         text check (nik ~ '^[0-9]{16}$'),
  religion    text check (religion in ('Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu')),
  gender      text check (gender in ('L', 'P')),
  birth_place text check (char_length(birth_place) between 2 and 80),
  birth_date  date check (birth_date between date '1940-01-01' and date '2015-12-31'),
  address     text check (char_length(address) <= 300),
  updated_at  timestamptz not null default now()
);
alter table public.profile_private enable row level security;
create policy "self_read" on public.profile_private for select to authenticated
  using (user_id = (select auth.uid()));
create policy "admin_all" on public.profile_private for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger trg_profile_private_updated before update on public.profile_private
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2. Preferensi notifikasi per kategori. Notifikasi kategori yang
--    dimatikan tidak pernah dibuat (BEFORE INSERT → batal).
-- ---------------------------------------------------------------------
create or replace function public.notification_category(p_type text)
returns text language sql immutable set search_path = '' as $$
  select case
    when p_type in ('assignment_new', 'assignment_graded') then 'tugas'
    when p_type in ('grade_finalized') then 'nilai'
    when p_type in ('quiz_new') then 'kuis'
    when p_type in ('forum_thread', 'forum_reply', 'forum_answer') then 'forum'
    when p_type in ('krs_submitted', 'krs_reviewed') then 'krs'
    when p_type in ('announcement') then 'pengumuman'
    when p_type in ('attendance_open') then 'absensi'
    when p_type in ('advising_session') then 'perwalian'
    when p_type in ('legalization_status') then 'legalisir'
    else 'lainnya'
  end
$$;

create table public.notification_preferences (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  disabled   text[] not null default '{}'
    check (disabled <@ array['tugas', 'nilai', 'kuis', 'forum', 'krs', 'pengumuman', 'absensi', 'perwalian', 'legalisir']),
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
create policy "self_all" on public.notification_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create trigger trg_notif_pref_updated before update on public.notification_preferences
  for each row execute function public.set_updated_at();

create or replace function public.filter_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.notification_preferences p
    where p.user_id = new.user_id and public.notification_category(new.type) = any (p.disabled)
  ) then
    return null; -- kategori dimatikan pengguna
  end if;
  return new;
end $$;
create trigger trg_filter_notification before insert on public.notifications
  for each row execute function public.filter_notification();

-- ---------------------------------------------------------------------
-- 3. Status baca pengumuman
-- ---------------------------------------------------------------------
create table public.announcement_reads (
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  read_at         timestamptz not null default now(),
  primary key (announcement_id, user_id)
);
create index on public.announcement_reads (user_id);
alter table public.announcement_reads enable row level security;
create policy "self_read" on public.announcement_reads for select to authenticated
  using (user_id = (select auth.uid()));
-- Hanya pengumuman yang memang terlihat oleh pengguna (RLS announcements ikut berlaku di subquery)
create policy "self_insert" on public.announcement_reads for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.announcements a where a.id = announcement_id));

-- ---------------------------------------------------------------------
-- 4. Legalisir transkrip
-- ---------------------------------------------------------------------
create type public.legalization_status as enum ('diajukan', 'diproses', 'siap', 'selesai', 'ditolak');

create table public.transcript_requests (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  copies       smallint not null check (copies between 1 and 10),
  purpose      text not null check (char_length(purpose) between 3 and 200),
  status       public.legalization_status not null default 'diajukan',
  admin_note   text check (char_length(admin_note) <= 500),
  processed_by uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index on public.transcript_requests (student_id, created_at desc);
create index on public.transcript_requests (status);
create index on public.transcript_requests (processed_by);
alter table public.transcript_requests enable row level security;
create policy "student_read" on public.transcript_requests for select to authenticated
  using (student_id = (select auth.uid()));
create policy "student_insert" on public.transcript_requests for insert to authenticated
  with check (
    student_id = (select auth.uid()) and status = 'diajukan' and admin_note is null and processed_by is null
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'mahasiswa')
  );
create policy "admin_all" on public.transcript_requests for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create trigger trg_transcript_req_updated before update on public.transcript_requests
  for each row execute function public.set_updated_at();

-- Batas 3 permohonan aktif per mahasiswa (anti-spam)
create or replace function public.limit_transcript_requests()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.transcript_requests
      where student_id = new.student_id and status in ('diajukan', 'diproses', 'siap')) >= 3 then
    raise exception 'Maksimal 3 permohonan legalisir yang sedang berjalan' using errcode = 'P0001';
  end if;
  return new;
end $$;
create trigger trg_limit_transcript_requests before insert on public.transcript_requests
  for each row execute function public.limit_transcript_requests();

create or replace function public.notify_transcript_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.notifications (user_id, type, title, body, link)
    values (new.student_id, 'legalization_status',
            case new.status
              when 'diproses' then 'Legalisir transkrip sedang diproses'
              when 'siap'     then 'Legalisir transkrip siap diambil di BAAK'
              when 'selesai'  then 'Legalisir transkrip selesai'
              when 'ditolak'  then 'Permohonan legalisir ditolak'
              else 'Status legalisir diperbarui'
            end,
            coalesce(new.admin_note, new.copies || ' lembar · ' || new.purpose),
            '/mahasiswa/khs/transkrip');
  end if;
  return null;
end $$;
create trigger trg_notify_transcript_status after update of status on public.transcript_requests
  for each row execute function public.notify_transcript_status();

-- ---------------------------------------------------------------------
-- 5. Jadwal perwalian (dosen wali → satu mahasiswa / semua bimbingan)
-- ---------------------------------------------------------------------
create table public.advising_sessions (
  id               uuid primary key default gen_random_uuid(),
  advisor_id       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  student_id       uuid references public.profiles(id) on delete cascade, -- null = semua bimbingan
  starts_at        timestamptz not null,
  duration_minutes smallint not null default 30 check (duration_minutes between 10 and 240),
  location         text not null check (char_length(location) between 2 and 200),
  note             text check (char_length(note) <= 500),
  created_at       timestamptz not null default now()
);
create index on public.advising_sessions (advisor_id, starts_at);
create index on public.advising_sessions (student_id);
alter table public.advising_sessions enable row level security;
create policy "advisor_all" on public.advising_sessions for all to authenticated
  using (advisor_id = (select auth.uid()))
  with check (
    advisor_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'dosen')
    and (student_id is null or public.is_advisor_of(student_id))
  );
create policy "student_read" on public.advising_sessions for select to authenticated
  using (
    student_id = (select auth.uid())
    or (student_id is null
        and advisor_id = (select p.advisor_id from public.profiles p where p.id = (select auth.uid())))
  );
create policy "admin_read" on public.advising_sessions for select to authenticated
  using ((select public.is_admin()));

create or replace function public.notify_advising_session()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (user_id, type, title, body, link)
  select p.id, 'advising_session', 'Jadwal perwalian baru',
         to_char(new.starts_at at time zone 'Asia/Jakarta', 'DD-MM-YYYY HH24.MI') || ' WIB · ' || new.location,
         '/kalender?bulan=' || to_char(new.starts_at at time zone 'Asia/Jakarta', 'YYYY-MM')
  from public.profiles p
  where p.role = 'mahasiswa' and p.advisor_id = new.advisor_id
    and (new.student_id is null or p.id = new.student_id);
  return null;
end $$;
create trigger trg_notify_advising_session after insert on public.advising_sessions
  for each row execute function public.notify_advising_session();

-- ---------------------------------------------------------------------
-- 6. Sesi login milik sendiri (auth.sessions tidak terekspos ke klien)
-- ---------------------------------------------------------------------
create or replace function public.my_sessions()
returns table (id uuid, created_at timestamptz, last_active_at timestamptz, user_agent text, ip text,
               aal text, is_current boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.created_at,
         coalesce(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at),
         s.user_agent, host(s.ip), s.aal::text,
         s.id::text = (select auth.jwt() ->> 'session_id')
  from auth.sessions s
  where s.user_id = (select auth.uid())
  order by 3 desc
  limit 20
$$;
revoke execute on function public.my_sessions() from public, anon;
grant execute on function public.my_sessions() to authenticated;

create or replace function public.revoke_my_session(p_session_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  if p_session_id::text = (select auth.jwt() ->> 'session_id') then
    raise exception 'Gunakan tombol Keluar untuk sesi saat ini' using errcode = 'P0001';
  end if;
  delete from auth.sessions where id = p_session_id and user_id = (select auth.uid());
  get diagnostics v_count = row_count;
  return v_count > 0;
end $$;
revoke execute on function public.revoke_my_session(uuid) from public, anon;
grant execute on function public.revoke_my_session(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 7. Pemantauan fokus saat kuis (pengganti proctoring kamera):
--    hitung berapa kali mahasiswa meninggalkan tab ujian.
-- ---------------------------------------------------------------------
alter table public.quiz_attempts add column focus_lost smallint not null default 0;

create or replace function public.record_quiz_focus_lost(p_attempt_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.quiz_attempts
  set focus_lost = least(focus_lost + 1, 999)
  where id = p_attempt_id and student_id = (select auth.uid()) and status = 'in_progress' and now() < deadline_at
$$;
revoke execute on function public.record_quiz_focus_lost(uuid) from public, anon;
grant execute on function public.record_quiz_focus_lost(uuid) to authenticated;
