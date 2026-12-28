-- =====================================================================
-- Fitur v3 (28 Des 2026): aturan akademik yang bisa diatur BAAK, EDOM
-- (evaluasi dosen oleh mahasiswa, anonim), pengiriman notifikasi via
-- email & push, log error aplikasi, health check. Semua tabel ber-RLS.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Konfigurasi internal (URL webhook & rahasia). Skema `private` tidak
--    diekspos PostgREST; hanya fungsi security definer yang membacanya.
--    Diisi per lingkungan (seed lokal / SQL produksi), kosong = fitur mati.
-- ---------------------------------------------------------------------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.app_config (
  key   text primary key check (key in ('notify_webhook_url', 'internal_secret')),
  value text not null
);

create or replace function private.config(p_key text)
returns text language sql stable security definer set search_path = '' as $$
  select value from private.app_config where key = p_key
$$;
revoke execute on function private.config(text) from public, anon, authenticated;

create or replace function private.secret_ok(p_secret text)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(length(p_secret) >= 16 and p_secret = private.config('internal_secret'), false)
$$;
revoke execute on function private.secret_ok(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. Aturan akademik (PRD §8 #1–#2): skala nilai huruf, batas SKS per IPS,
--    pengaturan umum. Baca: semua pengguna login. Ubah: admin lewat RPC
--    (validasi utuh + audit), bukan update baris satu per satu.
-- ---------------------------------------------------------------------
create table public.grade_scale (
  letter    text primary key check (letter ~ '^[A-E][A-E+-]?$'),
  min_score numeric(5,2) not null unique check (min_score between 0 and 100),
  point     numeric(3,2) not null check (point between 0 and 4)
);
alter table public.grade_scale enable row level security;
create policy "read_all" on public.grade_scale for select to authenticated using (true);

insert into public.grade_scale (letter, min_score, point) values
  ('A', 85, 4.00), ('AB', 75, 3.50), ('B', 65, 3.00), ('BC', 60, 2.50),
  ('C', 55, 2.00), ('D', 40, 1.00), ('E', 0, 0.00);

create table public.credit_limits (
  min_ips     numeric(3,2) primary key check (min_ips between 0 and 4),
  max_credits smallint not null check (max_credits between 1 and 30)
);
alter table public.credit_limits enable row level security;
create policy "read_all" on public.credit_limits for select to authenticated using (true);

insert into public.credit_limits (min_ips, max_credits) values
  (3.00, 24), (2.50, 21), (2.00, 18), (0.00, 15);

-- Baris tunggal (id selalu true)
create table public.academic_settings (
  id                   boolean primary key default true check (id),
  default_max_credits  smallint not null default 20 check (default_max_credits between 1 and 30),
  exam_min_attendance  smallint not null default 75 check (exam_min_attendance between 0 and 100),
  edom_min_responses   smallint not null default 3 check (edom_min_responses between 1 and 20),
  updated_at           timestamptz not null default now()
);
alter table public.academic_settings enable row level security;
create policy "read_all" on public.academic_settings for select to authenticated using (true);
insert into public.academic_settings default values;

-- Nilai huruf dari tabel skala (sebelumnya tertulis di fungsi)
create or replace function public.grade_letter(p_score numeric, out letter text, out point numeric)
language sql stable security definer set search_path = '' as $$
  select g.letter, g.point
  from public.grade_scale g
  where p_score is not null and g.min_score <= p_score
  order by g.min_score desc
  limit 1
$$;

-- Batas SKS dari tabel (mahasiswa baru tanpa IPS → default_max_credits)
create or replace function public.get_max_credits(p_student_id uuid)
returns smallint language sql stable security definer set search_path = '' as $$
  with last_ips as (
    select (select v.ips from public.v_student_semester_gpa v
            where v.student_id = p_student_id
            order by v.period_code desc limit 1) as ips
  )
  select coalesce(
    (select cl.max_credits from public.credit_limits cl, last_ips
     where last_ips.ips is not null and cl.min_ips <= last_ips.ips
     order by cl.min_ips desc limit 1),
    (select s.default_max_credits from public.academic_settings s)
  )::smallint
$$;

-- Simpan skala nilai: validasi utuh, hitung ulang nilai yang BELUM final.
create or replace function public.set_grade_scale(p_rows jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer; v_recomputed integer;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengubah skala nilai' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) not between 2 and 12 then
    raise exception 'Skala nilai harus berisi 2–12 tingkat' using errcode = 'P0001';
  end if;
  drop table if exists pg_temp._scale;
  create temp table _scale on commit drop as
    select upper(trim(r ->> 'letter')) as letter, (r ->> 'min_score')::numeric as min_score,
           (r ->> 'point')::numeric as point
    from jsonb_array_elements(p_rows) r;
  if exists (select 1 from _scale where letter is null or min_score is null or point is null) then
    raise exception 'Setiap tingkat wajib memiliki huruf, nilai minimum, dan bobot' using errcode = 'P0001';
  end if;
  if (select count(distinct letter) from _scale) <> (select count(*) from _scale)
     or (select count(distinct min_score) from _scale) <> (select count(*) from _scale) then
    raise exception 'Huruf dan nilai minimum tidak boleh kembar' using errcode = 'P0001';
  end if;
  if not exists (select 1 from _scale where min_score = 0) then
    raise exception 'Harus ada tingkat dengan nilai minimum 0' using errcode = 'P0001';
  end if;
  -- Bobot tidak boleh naik ketika nilai minimum turun
  if exists (
    select 1 from (select point, lag(point) over (order by min_score desc) as prev from _scale) t
    where t.prev is not null and t.point > t.prev
  ) then
    raise exception 'Bobot harus menurun mengikuti nilai minimum' using errcode = 'P0001';
  end if;

  delete from public.grade_scale where true;
  insert into public.grade_scale (letter, min_score, point) select letter, min_score, point from _scale;
  get diagnostics v_count = row_count;

  update public.grades set updated_at = now() where not is_finalized and total_score is not null;
  get diagnostics v_recomputed = row_count;

  insert into public.audit_logs (actor_id, action, entity, payload)
  values ((select auth.uid()), 'settings.grade_scale', 'grade_scale',
          jsonb_build_object('rows', p_rows, 'recomputed', v_recomputed));
  return v_recomputed;
end $$;

-- Simpan aturan batas SKS + pengaturan umum
create or replace function public.set_academic_rules(
  p_default_max_credits smallint, p_exam_min_attendance smallint, p_edom_min_responses smallint,
  p_credit_rows jsonb
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengubah aturan akademik' using errcode = '42501';
  end if;
  if jsonb_typeof(p_credit_rows) <> 'array' or jsonb_array_length(p_credit_rows) not between 1 and 10 then
    raise exception 'Aturan batas SKS harus berisi 1–10 tingkat' using errcode = 'P0001';
  end if;
  drop table if exists pg_temp._limits;
  create temp table _limits on commit drop as
    select (r ->> 'min_ips')::numeric as min_ips, (r ->> 'max_credits')::smallint as max_credits
    from jsonb_array_elements(p_credit_rows) r;
  if exists (select 1 from _limits where min_ips is null or max_credits is null) then
    raise exception 'Setiap tingkat wajib memiliki IPS minimum dan batas SKS' using errcode = 'P0001';
  end if;
  if (select count(distinct min_ips) from _limits) <> (select count(*) from _limits) then
    raise exception 'IPS minimum tidak boleh kembar' using errcode = 'P0001';
  end if;
  if not exists (select 1 from _limits where min_ips = 0) then
    raise exception 'Harus ada tingkat dengan IPS minimum 0,00' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from (select max_credits, lag(max_credits) over (order by min_ips desc) as prev from _limits) t
    where t.prev is not null and t.max_credits > t.prev
  ) then
    raise exception 'Batas SKS harus menurun mengikuti IPS minimum' using errcode = 'P0001';
  end if;

  delete from public.credit_limits where true;
  insert into public.credit_limits (min_ips, max_credits) select min_ips, max_credits from _limits;
  update public.academic_settings
  set default_max_credits = p_default_max_credits,
      exam_min_attendance = p_exam_min_attendance,
      edom_min_responses = p_edom_min_responses,
      updated_at = now()
  where id;

  insert into public.audit_logs (actor_id, action, entity, payload)
  values ((select auth.uid()), 'settings.academic_rules', 'academic_settings',
          jsonb_build_object('default_max_credits', p_default_max_credits,
                             'exam_min_attendance', p_exam_min_attendance,
                             'edom_min_responses', p_edom_min_responses, 'credit_limits', p_credit_rows));
end $$;

revoke execute on function public.set_grade_scale(jsonb),
  public.set_academic_rules(smallint, smallint, smallint, jsonb) from public, anon;
grant execute on function public.set_grade_scale(jsonb),
  public.set_academic_rules(smallint, smallint, smallint, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 2. EDOM — evaluasi dosen oleh mahasiswa (anonim).
--    Jawaban hanya bisa dikirim lewat RPC; dosen & admin hanya melihat
--    agregat, dan baru bila jumlah responden ≥ edom_min_responses.
-- ---------------------------------------------------------------------
alter table public.academic_periods add column edom_open boolean not null default false;

create table public.edom_questions (
  id       smallint generated always as identity primary key,
  position smallint not null,
  category text not null check (category in ('Pedagogik', 'Profesional', 'Kepribadian', 'Sosial')),
  text     text not null check (char_length(text) between 10 and 200),
  active   boolean not null default true
);
create index on public.edom_questions (position);
alter table public.edom_questions enable row level security;
create policy "read_all" on public.edom_questions for select to authenticated using (true);
create policy "admin_all" on public.edom_questions for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

insert into public.edom_questions (position, category, text) values
  (1, 'Pedagogik', 'Dosen menyampaikan RPS, tujuan, dan kontrak perkuliahan di awal semester.'),
  (2, 'Pedagogik', 'Dosen menjelaskan materi dengan runtut dan mudah dipahami.'),
  (3, 'Pedagogik', 'Dosen memberi contoh dan latihan yang membantu memahami materi.'),
  (4, 'Pedagogik', 'Tugas dan ujian sesuai dengan materi yang diajarkan.'),
  (5, 'Profesional', 'Dosen menguasai materi dan mengaitkannya dengan perkembangan terkini.'),
  (6, 'Profesional', 'Dosen memberi umpan balik dan nilai tugas tepat waktu.'),
  (7, 'Kepribadian', 'Dosen hadir dan memulai perkuliahan tepat waktu.'),
  (8, 'Kepribadian', 'Dosen bersikap adil dan menghargai pendapat mahasiswa.'),
  (9, 'Sosial', 'Dosen mudah dihubungi untuk konsultasi di luar kelas.'),
  (10, 'Sosial', 'Dosen mendorong mahasiswa aktif berdiskusi dan bekerja sama.');

create table public.edom_responses (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.course_classes(id) on delete cascade,
  student_id   uuid not null references public.profiles(id) on delete cascade,
  comment      text check (char_length(comment) <= 1000),
  submitted_at timestamptz not null default now(),
  unique (class_id, student_id)
);
create index on public.edom_responses (student_id);
alter table public.edom_responses enable row level security;
-- Mahasiswa hanya melihat miliknya (untuk menandai "sudah diisi"); tidak ada policy tulis.
create policy "self_read" on public.edom_responses for select to authenticated
  using (student_id = (select auth.uid()));

create table public.edom_answers (
  response_id uuid not null references public.edom_responses(id) on delete cascade,
  question_id smallint not null references public.edom_questions(id) on delete restrict,
  score       smallint not null check (score between 1 and 5),
  primary key (response_id, question_id)
);
create index on public.edom_answers (question_id);
alter table public.edom_answers enable row level security;
create policy "self_read" on public.edom_answers for select to authenticated
  using (exists (select 1 from public.edom_responses r
                 where r.id = response_id and r.student_id = (select auth.uid())));

create or replace function public.submit_edom(p_class_id uuid, p_scores jsonb, p_comment text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_id uuid; v_missing integer;
begin
  if v_uid is null or public.get_my_role() <> 'mahasiswa' then
    raise exception 'Hanya mahasiswa yang dapat mengisi EDOM' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.enrollments e
    join public.course_classes cc on cc.id = e.class_id
    join public.academic_periods p on p.id = cc.period_id
    where e.class_id = p_class_id and e.student_id = v_uid and e.status <> 'dropped' and p.edom_open
  ) then
    raise exception 'EDOM untuk kelas ini belum dibuka atau Anda bukan peserta kelas' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.edom_responses where class_id = p_class_id and student_id = v_uid) then
    raise exception 'EDOM untuk kelas ini sudah Anda isi' using errcode = 'P0001';
  end if;
  if jsonb_typeof(p_scores) <> 'object' then
    raise exception 'Format jawaban tidak valid' using errcode = 'P0001';
  end if;
  select count(*) into v_missing from public.edom_questions q
  where q.active and not (
    p_scores ? q.id::text and (p_scores ->> q.id::text) ~ '^[1-5]$'
  );
  if v_missing > 0 then
    raise exception 'Semua pernyataan wajib dinilai 1–5' using errcode = 'P0001';
  end if;

  insert into public.edom_responses (class_id, student_id, comment)
  values (p_class_id, v_uid, nullif(trim(p_comment), ''))
  returning id into v_id;
  insert into public.edom_answers (response_id, question_id, score)
  select v_id, q.id, (p_scores ->> q.id::text)::smallint
  from public.edom_questions q where q.active;
  return v_id;
end $$;

-- Ringkasan satu kelas: untuk dosen pengampu & admin. Anonim — tanpa id/waktu;
-- skor & komentar kosong bila responden < ambang.
create or replace function public.edom_class_summary(p_class_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_threshold smallint := (select edom_min_responses from public.academic_settings);
  v_responses integer;
  v_enrolled integer;
  v_visible boolean;
begin
  if not (public.is_admin() or public.is_class_lecturer(p_class_id)) then
    raise exception 'Tidak berhak melihat hasil EDOM kelas ini' using errcode = '42501';
  end if;
  select count(*) into v_responses from public.edom_responses where class_id = p_class_id;
  select count(*) into v_enrolled from public.enrollments where class_id = p_class_id and status <> 'dropped';
  v_visible := v_responses >= v_threshold;
  return jsonb_build_object(
    'responses', v_responses,
    'enrolled', v_enrolled,
    'threshold', v_threshold,
    'visible', v_visible,
    'average', case when v_visible then (
      select round(avg(a.score), 2) from public.edom_answers a
      join public.edom_responses r on r.id = a.response_id where r.class_id = p_class_id) end,
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', q.id, 'position', q.position, 'category', q.category, 'text', q.text,
               'average', case when v_visible then s.avg_score end,
               'distribution', case when v_visible then s.dist end)
             order by q.position)
      from public.edom_questions q
      left join lateral (
        select round(avg(a.score), 2) as avg_score,
               jsonb_build_array(count(*) filter (where a.score = 1), count(*) filter (where a.score = 2),
                                 count(*) filter (where a.score = 3), count(*) filter (where a.score = 4),
                                 count(*) filter (where a.score = 5)) as dist
        from public.edom_answers a join public.edom_responses r on r.id = a.response_id
        where r.class_id = p_class_id and a.question_id = q.id
      ) s on true
      where q.active or s.avg_score is not null
    ), '[]'::jsonb),
    'comments', case when v_visible then coalesce((
      select jsonb_agg(c.comment order by random()) from public.edom_responses c
      where c.class_id = p_class_id and c.comment is not null), '[]'::jsonb) else '[]'::jsonb end
  );
end $$;

-- Rekap per kelas untuk BAAK pada satu periode (rata-rata hanya bila ≥ ambang)
create or replace function public.edom_period_overview(p_period_id uuid)
returns table (class_id uuid, course_code text, course_name text, class_name text, lecturer_name text,
               enrolled integer, responses integer, average numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_threshold smallint := (select edom_min_responses from public.academic_settings);
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat melihat rekap EDOM' using errcode = '42501';
  end if;
  return query
  select cc.id, c.code, c.name, cc.class_name, l.full_name,
         (select count(*)::integer from public.enrollments e where e.class_id = cc.id and e.status <> 'dropped'),
         (select count(*)::integer from public.edom_responses r where r.class_id = cc.id),
         (select case when count(distinct r.id) >= v_threshold then round(avg(a.score), 2) end
          from public.edom_responses r join public.edom_answers a on a.response_id = r.id
          where r.class_id = cc.id)
  from public.course_classes cc
  join public.courses c on c.id = cc.course_id
  join public.profiles l on l.id = cc.lecturer_id
  where cc.period_id = p_period_id
  order by c.code, cc.class_name;
end $$;

-- Buka/tutup EDOM satu periode (+ notifikasi ke peserta saat dibuka)
create or replace function public.set_edom_open(p_period_id uuid, p_open boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare v_was boolean;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat membuka EDOM' using errcode = '42501';
  end if;
  select edom_open into v_was from public.academic_periods where id = p_period_id for update;
  if not found then
    raise exception 'Periode tidak ditemukan' using errcode = 'P0001';
  end if;
  update public.academic_periods set edom_open = p_open where id = p_period_id;
  if p_open and not v_was then
    insert into public.notifications (user_id, type, title, body, link)
    select distinct e.student_id, 'edom_open', 'EDOM semester ini dibuka',
           'Isi evaluasi dosen untuk setiap mata kuliah Anda. Jawaban bersifat anonim.', '/mahasiswa/edom'
    from public.enrollments e
    join public.course_classes cc on cc.id = e.class_id
    where cc.period_id = p_period_id and e.status <> 'dropped';
  end if;
  insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
  values ((select auth.uid()), case when p_open then 'edom.open' else 'edom.close' end,
          'academic_periods', p_period_id, '{}'::jsonb);
end $$;

revoke execute on function public.submit_edom(uuid, jsonb, text), public.edom_class_summary(uuid),
  public.edom_period_overview(uuid), public.set_edom_open(uuid, boolean) from public, anon;
grant execute on function public.submit_edom(uuid, jsonb, text), public.edom_class_summary(uuid),
  public.edom_period_overview(uuid), public.set_edom_open(uuid, boolean) to authenticated;

-- Kategori notifikasi baru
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
    when p_type in ('edom_open') then 'edom'
    else 'lainnya'
  end
$$;
alter table public.notification_preferences drop constraint notification_preferences_disabled_check;
alter table public.notification_preferences add constraint notification_preferences_disabled_check
  check (disabled <@ array['tugas', 'nilai', 'kuis', 'forum', 'krs', 'pengumuman', 'absensi', 'perwalian',
                           'legalisir', 'edom']);

-- ---------------------------------------------------------------------
-- 3. Pengiriman notifikasi ke luar aplikasi: email & web push.
--    Setelah notifikasi dibuat, DB memanggil webhook aplikasi (pg_net,
--    asinkron) dengan isi lengkap — aplikasi tidak perlu kunci service role.
-- ---------------------------------------------------------------------
create extension if not exists pg_net with schema extensions;

alter table public.notification_preferences add column email_enabled boolean not null default true;

create table public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  endpoint     text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh       text not null check (char_length(p256dh) between 20 and 200),
  auth         text not null check (char_length(auth) between 8 and 100),
  user_agent   text check (char_length(user_agent) <= 300),
  created_at   timestamptz not null default now()
);
create index on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
create policy "self_all" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.dispatch_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_url text := private.config('notify_webhook_url');
  v_secret text := private.config('internal_secret');
  v_email text;
  v_name text;
  v_push jsonb;
begin
  if v_url is null or v_secret is null then
    return null;
  end if;
  select case when coalesce(np.email_enabled, true) then u.email end, p.full_name
    into v_email, v_name
  from public.profiles p
  join auth.users u on u.id = p.id
  left join public.notification_preferences np on np.user_id = p.id
  where p.id = new.user_id;
  select coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)),
                  '[]'::jsonb)
    into v_push
  from public.push_subscriptions s where s.user_id = new.user_id;
  if v_email is null and jsonb_array_length(v_push) = 0 then
    return null;
  end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object(
      'id', new.id, 'type', new.type, 'category', public.notification_category(new.type),
      'title', new.title, 'body', new.body, 'link', new.link,
      'recipient', jsonb_build_object('name', v_name, 'email', v_email), 'push', v_push),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-internal-secret', v_secret),
    timeout_milliseconds := 8000
  );
  return null;
exception when others then
  -- Pengiriman keluar tidak boleh menggagalkan notifikasi di aplikasi
  raise warning 'dispatch_notification gagal: %', sqlerrm;
  return null;
end $$;
create trigger trg_dispatch_notification after insert on public.notifications
  for each row execute function public.dispatch_notification();
revoke execute on function public.dispatch_notification() from public, anon, authenticated;

-- Langganan push kedaluwarsa (410/404) dihapus oleh webhook (dibuktikan dengan rahasia internal)
create or replace function public.prune_push_subscription(p_secret text, p_endpoint text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if not private.secret_ok(p_secret) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
  get diagnostics v_count = row_count;
  return v_count > 0;
end $$;
revoke execute on function public.prune_push_subscription(text, text) from public;
grant execute on function public.prune_push_subscription(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Log error aplikasi (pengganti Sentry tanpa layanan pihak ketiga).
--    Ditulis server aplikasi (rahasia internal), dibaca admin.
-- ---------------------------------------------------------------------
create table public.app_errors (
  id         bigint generated always as identity primary key,
  kind       text not null check (kind in ('server', 'client')),
  message    text not null check (char_length(message) <= 2000),
  digest     text check (char_length(digest) <= 100),
  path       text check (char_length(path) <= 500),
  method     text check (char_length(method) <= 10),
  stack      text check (char_length(stack) <= 8000),
  user_id    uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.app_errors (created_at desc);
create index on public.app_errors (user_id);
alter table public.app_errors enable row level security;
create policy "admin_read" on public.app_errors for select to authenticated
  using ((select public.is_admin()));
create policy "admin_delete" on public.app_errors for delete to authenticated
  using ((select public.is_admin()));

create or replace function public.log_app_error(
  p_secret text, p_kind text, p_message text, p_digest text default null, p_path text default null,
  p_method text default null, p_stack text default null, p_user_id uuid default null
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.secret_ok(p_secret) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  insert into public.app_errors (kind, message, digest, path, method, stack, user_id)
  values (p_kind, left(p_message, 2000), left(p_digest, 100), left(p_path, 500), left(p_method, 10),
          left(p_stack, 8000), p_user_id);
  -- Simpan 60 hari terakhir saja
  delete from public.app_errors where created_at < now() - interval '60 days';
end $$;
revoke execute on function public.log_app_error(text, text, text, text, text, text, text, uuid) from public;
grant execute on function public.log_app_error(text, text, text, text, text, text, text, uuid)
  to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Health check untuk pemantauan uptime (tanpa data sensitif)
-- ---------------------------------------------------------------------
create or replace function public.health_check()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('db', 'ok', 'time', now(),
                            'active_period', (select code from public.academic_periods where is_active))
$$;
revoke execute on function public.health_check() from public;
grant execute on function public.health_check() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Audit tambahan: status legalisir & perubahan periode
-- ---------------------------------------------------------------------
create or replace function public.audit_transcript_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status is distinct from old.status then
    insert into public.audit_logs (actor_id, action, entity, entity_id, payload)
    values ((select auth.uid()), 'legalization.' || new.status, 'transcript_requests', new.id,
            jsonb_build_object('from', old.status, 'to', new.status, 'note', new.admin_note));
  end if;
  return null;
end $$;
create trigger trg_audit_transcript_status after update of status on public.transcript_requests
  for each row execute function public.audit_transcript_status();
revoke execute on function public.audit_transcript_status() from public, anon, authenticated;

grant execute on all functions in schema public to service_role;
