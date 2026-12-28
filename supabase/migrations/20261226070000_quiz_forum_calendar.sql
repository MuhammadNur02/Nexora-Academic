-- Fase 7: Kuis & ujian online, forum diskusi kelas, kalender akademik.
-- Prinsip: kunci jawaban & skor tidak pernah terbaca mahasiswa lewat tabel; semua aksi mahasiswa lewat RPC.

-- =====================================================================
-- 1. TIPE
-- =====================================================================
create type public.quiz_kind         as enum ('kuis', 'uts', 'uas');
create type public.question_kind     as enum ('mcq', 'true_false', 'essay');
create type public.attempt_status    as enum ('in_progress', 'submitted');
create type public.calendar_category as enum ('akademik', 'ujian', 'libur');

-- =====================================================================
-- 2. KUIS
-- =====================================================================
create table public.quizzes (
  id                 uuid primary key default gen_random_uuid(),
  class_id           uuid not null references public.course_classes(id) on delete cascade,
  kind               public.quiz_kind not null default 'kuis',
  title              text not null check (char_length(title) between 3 and 200),
  description        text not null default '' check (char_length(description) <= 4000),
  opens_at           timestamptz not null,
  closes_at          timestamptz not null,
  duration_minutes   smallint not null check (duration_minutes between 5 and 300),
  shuffle_questions  boolean not null default true,
  show_score         boolean not null default false,
  is_published       boolean not null default false,
  created_by         uuid not null references public.profiles(id) on delete restrict,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index on public.quizzes (class_id, opens_at);
create index on public.quizzes (created_by);
create trigger trg_quizzes_updated before update on public.quizzes
  for each row execute function public.set_updated_at();

create table public.quiz_questions (
  id          uuid primary key default gen_random_uuid(),
  quiz_id     uuid not null references public.quizzes(id) on delete cascade,
  position    smallint not null check (position between 1 and 200),
  kind        public.question_kind not null,
  prompt      text not null check (char_length(prompt) between 1 and 4000),
  options     text[] not null default '{}',
  points      numeric(5,2) not null default 1 check (points > 0 and points <= 100),
  created_at  timestamptz not null default now(),
  check (
    (kind = 'mcq' and cardinality(options) between 2 and 6)
    or (kind = 'true_false' and options = array['Benar', 'Salah'])
    or (kind = 'essay' and cardinality(options) = 0)
  )
);
create index on public.quiz_questions (quiz_id, position);

-- Kunci jawaban terpisah: RLS hanya dosen pengampu.
create table public.quiz_answer_keys (
  question_id    uuid primary key references public.quiz_questions(id) on delete cascade,
  correct_index  smallint not null check (correct_index between 0 and 5)
);

create table public.quiz_attempts (
  id              uuid primary key default gen_random_uuid(),
  quiz_id         uuid not null references public.quizzes(id) on delete cascade,
  student_id      uuid not null references public.profiles(id) on delete cascade,
  status          public.attempt_status not null default 'in_progress',
  question_order  uuid[] not null,
  started_at      timestamptz not null default now(),
  deadline_at     timestamptz not null,
  submitted_at    timestamptz,
  score           numeric(6,2),
  max_score       numeric(6,2),
  needs_grading   boolean not null default false,
  unique (quiz_id, student_id)
);
create index on public.quiz_attempts (student_id);

create table public.quiz_answers (
  attempt_id      uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id     uuid not null references public.quiz_questions(id) on delete cascade,
  choice          smallint check (choice between 0 and 5),
  essay           text check (char_length(essay) <= 10000),
  points_awarded  numeric(5,2) check (points_awarded >= 0),
  feedback        text check (char_length(feedback) <= 2000),
  updated_at      timestamptz not null default now(),
  primary key (attempt_id, question_id)
);
create index on public.quiz_answers (question_id);

-- =====================================================================
-- 3. FORUM
-- =====================================================================
create table public.forum_threads (
  id                uuid primary key default gen_random_uuid(),
  class_id          uuid not null references public.course_classes(id) on delete cascade,
  author_id         uuid not null references public.profiles(id) on delete cascade,
  title             text not null check (char_length(title) between 3 and 200),
  body              text not null check (char_length(body) between 1 and 5000),
  meeting_number    smallint check (meeting_number between 1 and 16),
  is_pinned         boolean not null default false,
  reply_count       integer not null default 0,
  has_answer        boolean not null default false,
  last_activity_at  timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on public.forum_threads (class_id, is_pinned desc, last_activity_at desc);
create index on public.forum_threads (author_id);
create trigger trg_forum_threads_updated before update on public.forum_threads
  for each row execute function public.set_updated_at();

create table public.forum_posts (
  id          uuid primary key default gen_random_uuid(),
  thread_id   uuid not null references public.forum_threads(id) on delete cascade,
  author_id   uuid not null references public.profiles(id) on delete cascade,
  body        text not null check (char_length(body) between 1 and 5000),
  is_answer   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index on public.forum_posts (thread_id, created_at);
create index on public.forum_posts (author_id);
create trigger trg_forum_posts_updated before update on public.forum_posts
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 4. KALENDER AKADEMIK
-- =====================================================================
create table public.calendar_events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 3 and 200),
  description  text not null default '' check (char_length(description) <= 2000),
  category     public.calendar_category not null,
  starts_on    date not null,
  ends_on      date not null,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index on public.calendar_events (starts_on, ends_on);
create index on public.calendar_events (created_by);
create trigger trg_calendar_events_updated before update on public.calendar_events
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 5. HELPER RBAC
-- =====================================================================
create or replace function public.is_quiz_lecturer(p_quiz_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.quizzes q
                 join public.course_classes cc on cc.id = q.class_id
                 where q.id = p_quiz_id and cc.lecturer_id = (select auth.uid()))
$$;

create or replace function public.has_quiz_attempt(p_quiz_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.quiz_attempts
                 where quiz_id = p_quiz_id and student_id = (select auth.uid()))
$$;

create or replace function public.quiz_has_attempts(p_quiz_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.quiz_attempts where quiz_id = p_quiz_id)
$$;

create or replace function public.thread_class(p_thread_id uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select class_id from public.forum_threads where id = p_thread_id
$$;

-- =====================================================================
-- 6. RLS
-- =====================================================================
alter table public.quizzes          enable row level security;
alter table public.quiz_questions   enable row level security;
alter table public.quiz_answer_keys enable row level security;
alter table public.quiz_attempts    enable row level security;
alter table public.quiz_answers     enable row level security;
alter table public.forum_threads    enable row level security;
alter table public.forum_posts      enable row level security;
alter table public.calendar_events  enable row level security;

-- 6.1 Kuis
create policy "student_read_published" on public.quizzes for select to authenticated
  using (is_published and public.is_enrolled(class_id));
create policy "lecturer_read" on public.quizzes for select to authenticated
  using (public.is_class_lecturer(class_id) or public.is_admin());
create policy "lecturer_insert" on public.quizzes for insert to authenticated
  with check (public.is_class_lecturer(class_id) and created_by = (select auth.uid()));
create policy "lecturer_update" on public.quizzes for update to authenticated
  using (public.is_class_lecturer(class_id)) with check (public.is_class_lecturer(class_id));
create policy "lecturer_delete_without_attempts" on public.quizzes for delete to authenticated
  using (public.is_class_lecturer(class_id) and not public.quiz_has_attempts(id));

-- 6.2 Soal: mahasiswa hanya setelah memulai pengerjaan; dosen hanya ubah selama belum ada pengerjaan.
create policy "student_read_during_attempt" on public.quiz_questions for select to authenticated
  using (public.has_quiz_attempt(quiz_id));
create policy "lecturer_read" on public.quiz_questions for select to authenticated
  using (public.is_quiz_lecturer(quiz_id) or public.is_admin());
create policy "lecturer_insert" on public.quiz_questions for insert to authenticated
  with check (public.is_quiz_lecturer(quiz_id) and not public.quiz_has_attempts(quiz_id));
create policy "lecturer_update" on public.quiz_questions for update to authenticated
  using (public.is_quiz_lecturer(quiz_id) and not public.quiz_has_attempts(quiz_id))
  with check (public.is_quiz_lecturer(quiz_id));
create policy "lecturer_delete" on public.quiz_questions for delete to authenticated
  using (public.is_quiz_lecturer(quiz_id) and not public.quiz_has_attempts(quiz_id));

-- 6.3 Kunci jawaban: hanya dosen pengampu.
create policy "lecturer_all" on public.quiz_answer_keys for all to authenticated
  using (public.is_quiz_lecturer((select quiz_id from public.quiz_questions where id = question_id)))
  with check (public.is_quiz_lecturer((select quiz_id from public.quiz_questions where id = question_id))
              and not public.quiz_has_attempts((select quiz_id from public.quiz_questions where id = question_id)));

-- 6.4 Pengerjaan & jawaban: dosen baca; mahasiswa lewat RPC get_my_quiz_attempt (skor disamarkan).
create policy "lecturer_read" on public.quiz_attempts for select to authenticated
  using (public.is_quiz_lecturer(quiz_id) or public.is_admin());
create policy "lecturer_read" on public.quiz_answers for select to authenticated
  using (public.is_quiz_lecturer((select quiz_id from public.quiz_attempts where id = attempt_id)) or public.is_admin());

-- 6.5 Forum
create policy "member_read" on public.forum_threads for select to authenticated
  using (public.is_enrolled(class_id) or public.is_class_lecturer(class_id) or public.is_admin());
create policy "member_insert" on public.forum_threads for insert to authenticated
  with check ((public.is_enrolled(class_id) or public.is_class_lecturer(class_id)) and author_id = (select auth.uid()));
create policy "author_or_lecturer_update" on public.forum_threads for update to authenticated
  using (author_id = (select auth.uid()) or public.is_class_lecturer(class_id))
  with check (author_id = (select auth.uid()) or public.is_class_lecturer(class_id));
create policy "author_lecturer_admin_delete" on public.forum_threads for delete to authenticated
  using (author_id = (select auth.uid()) or public.is_class_lecturer(class_id) or public.is_admin());

create policy "member_read" on public.forum_posts for select to authenticated
  using (public.is_enrolled(public.thread_class(thread_id)) or public.is_class_lecturer(public.thread_class(thread_id))
         or public.is_admin());
create policy "member_insert" on public.forum_posts for insert to authenticated
  with check ((public.is_enrolled(public.thread_class(thread_id)) or public.is_class_lecturer(public.thread_class(thread_id)))
              and author_id = (select auth.uid()));
create policy "author_or_lecturer_update" on public.forum_posts for update to authenticated
  using (author_id = (select auth.uid()) or public.is_class_lecturer(public.thread_class(thread_id)))
  with check (author_id = (select auth.uid()) or public.is_class_lecturer(public.thread_class(thread_id)));
create policy "author_lecturer_admin_delete" on public.forum_posts for delete to authenticated
  using (author_id = (select auth.uid()) or public.is_class_lecturer(public.thread_class(thread_id)) or public.is_admin());

-- 6.6 Kalender: semua pengguna login membaca, hanya admin menulis.
create policy "authenticated_read" on public.calendar_events for select to authenticated using (true);
create policy "admin_insert" on public.calendar_events for insert to authenticated with check (public.is_admin());
create policy "admin_update" on public.calendar_events for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin_delete" on public.calendar_events for delete to authenticated using (public.is_admin());

-- =====================================================================
-- 7. TRIGGER PELINDUNG & NOTIFIKASI FORUM
-- =====================================================================
-- Kolom turunan/moderasi tidak bisa diubah sembarang orang dari client.
create or replace function public.protect_forum_thread()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      new.is_pinned := false; new.reply_count := 0; new.has_answer := false; new.last_activity_at := now();
    else
      new.class_id := old.class_id; new.author_id := old.author_id;
      new.reply_count := old.reply_count; new.has_answer := old.has_answer;
      new.last_activity_at := old.last_activity_at;
      if not public.is_class_lecturer(old.class_id) then new.is_pinned := old.is_pinned; end if;
      if old.author_id <> (select auth.uid()) then new.title := old.title; new.body := old.body; end if;
    end if;
  end if;
  return new;
end $$;
create trigger a_trg_protect_forum_thread before insert or update on public.forum_threads
  for each row execute function public.protect_forum_thread();

create or replace function public.protect_forum_post()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      new.is_answer := false;
    else
      new.thread_id := old.thread_id; new.author_id := old.author_id;
      if not public.is_class_lecturer(public.thread_class(old.thread_id)) then new.is_answer := old.is_answer; end if;
      if old.author_id <> (select auth.uid()) then new.body := old.body; end if;
    end if;
  end if;
  return new;
end $$;
create trigger a_trg_protect_forum_post before insert or update on public.forum_posts
  for each row execute function public.protect_forum_post();

create or replace function public.forum_link(p_user_id uuid, p_class_id uuid, p_thread_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case when (select role from public.profiles where id = p_user_id) = 'dosen'
              then '/dosen/kelas/' || p_class_id || '/forum/' || p_thread_id
              else '/mahasiswa/perkuliahan/' || p_class_id || '/forum/' || p_thread_id end
$$;

create or replace function public.after_forum_post()
returns trigger language plpgsql security definer set search_path = '' as $$
declare t public.forum_threads; v_thread uuid := coalesce(new.thread_id, old.thread_id);
begin
  update public.forum_threads ft set
    reply_count = (select count(*) from public.forum_posts p where p.thread_id = v_thread),
    has_answer = exists (select 1 from public.forum_posts p where p.thread_id = v_thread and p.is_answer),
    last_activity_at = case when tg_op = 'INSERT' then now() else ft.last_activity_at end
  where ft.id = v_thread
  returning * into t;

  if tg_op = 'INSERT' and t.id is not null and t.author_id <> new.author_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (t.author_id, 'forum_reply', 'Balasan baru: ' || t.title, left(new.body, 140),
            public.forum_link(t.author_id, t.class_id, t.id));
  end if;
  if tg_op = 'UPDATE' and new.is_answer and not old.is_answer and new.author_id <> t.author_id then
    insert into public.notifications (user_id, type, title, body, link)
    values (t.author_id, 'forum_answer', 'Pertanyaanmu dijawab dosen', t.title,
            public.forum_link(t.author_id, t.class_id, t.id));
  end if;
  return null;
end $$;
create trigger trg_after_forum_post after insert or delete or update of is_answer on public.forum_posts
  for each row execute function public.after_forum_post();

-- Diskusi baru dari mahasiswa → dosen pengampu; dari dosen → seluruh mahasiswa aktif.
create or replace function public.notify_forum_thread()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_lecturer uuid;
begin
  select lecturer_id into v_lecturer from public.course_classes where id = new.class_id;
  if new.author_id = v_lecturer then
    insert into public.notifications (user_id, type, title, body, link)
    select e.student_id, 'forum_thread', 'Diskusi baru dari dosen: ' || new.title, left(new.body, 140),
           '/mahasiswa/perkuliahan/' || new.class_id || '/forum/' || new.id
    from public.enrollments e where e.class_id = new.class_id and e.status = 'active';
  elsif v_lecturer is not null then
    insert into public.notifications (user_id, type, title, body, link)
    values (v_lecturer, 'forum_thread', 'Diskusi baru: ' || new.title, left(new.body, 140),
            '/dosen/kelas/' || new.class_id || '/forum/' || new.id);
  end if;
  return null;
end $$;
create trigger trg_notify_forum_thread after insert on public.forum_threads
  for each row execute function public.notify_forum_thread();

-- Kuis diterbitkan → notifikasi mahasiswa aktif.
create or replace function public.notify_quiz_published()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_published and (tg_op = 'INSERT' or not old.is_published) then
    insert into public.notifications (user_id, type, title, body, link)
    select e.student_id, 'quiz_new', upper(new.kind::text) || ' baru: ' || new.title,
           c.name, '/mahasiswa/kuis/' || new.id
    from public.enrollments e
    join public.course_classes cc on cc.id = e.class_id
    join public.courses c on c.id = cc.course_id
    where e.class_id = new.class_id and e.status = 'active';
  end if;
  return null;
end $$;
create trigger trg_notify_quiz after insert or update of is_published on public.quizzes
  for each row execute function public.notify_quiz_published();

-- Kuis yang sudah dikerjakan tidak boleh diubah jadwal/isi intinya.
create or replace function public.protect_quiz_with_attempts()
returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and public.quiz_has_attempts(old.id) then
    if new.class_id <> old.class_id or new.duration_minutes <> old.duration_minutes
       or new.opens_at <> old.opens_at or new.shuffle_questions <> old.shuffle_questions or new.kind <> old.kind then
      raise exception 'Kuis sudah dikerjakan mahasiswa; jadwal mulai, durasi, dan jenis tidak dapat diubah'
        using errcode = 'P0001';
    end if;
    if old.is_published and not new.is_published then
      raise exception 'Kuis yang sudah dikerjakan tidak dapat ditarik' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger a_trg_protect_quiz before update on public.quizzes
  for each row execute function public.protect_quiz_with_attempts();

-- =====================================================================
-- 8. RPC KUIS
-- =====================================================================
create or replace function public._grade_quiz_attempt(p_attempt_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.quiz_answers qa set points_awarded =
    case when k.correct_index = qa.choice then qq.points else 0 end
  from public.quiz_questions qq
  join public.quiz_answer_keys k on k.question_id = qq.id
  where qa.attempt_id = p_attempt_id and qq.id = qa.question_id and qq.kind <> 'essay';

  update public.quiz_attempts a set
    max_score = s.max_score,
    score = s.score,
    needs_grading = s.pending > 0
  from (
    select coalesce(sum(qq.points), 0) as max_score,
           coalesce(sum(qa.points_awarded), 0) as score,
           count(*) filter (where qq.kind = 'essay' and qa.essay is not null and btrim(qa.essay) <> ''
                            and qa.points_awarded is null) as pending
    from public.quiz_attempts att
    join public.quiz_questions qq on qq.quiz_id = att.quiz_id
    left join public.quiz_answers qa on qa.attempt_id = att.id and qa.question_id = qq.id
    where att.id = p_attempt_id
  ) s
  where a.id = p_attempt_id;
end $$;

create or replace function public.start_quiz_attempt(p_quiz_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare q public.quizzes; v_id uuid; v_order uuid[];
begin
  select * into q from public.quizzes where id = p_quiz_id;
  if q.id is null or not q.is_published then
    raise exception 'Kuis tidak ditemukan' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.enrollments
                 where class_id = q.class_id and student_id = (select auth.uid()) and status = 'active') then
    raise exception 'Anda tidak terdaftar di kelas ini' using errcode = '42501';
  end if;
  select id into v_id from public.quiz_attempts where quiz_id = p_quiz_id and student_id = (select auth.uid());
  if v_id is not null then return v_id; end if;
  if now() < q.opens_at then raise exception 'Kuis belum dibuka' using errcode = 'P0001'; end if;
  if now() >= q.closes_at then raise exception 'Kuis sudah ditutup' using errcode = 'P0001'; end if;

  select array_agg(id order by case when q.shuffle_questions then random() else 0 end, position)
    into v_order from public.quiz_questions where quiz_id = p_quiz_id;
  if v_order is null then raise exception 'Kuis belum memiliki soal' using errcode = 'P0001'; end if;

  insert into public.quiz_attempts (quiz_id, student_id, question_order, deadline_at)
  values (p_quiz_id, (select auth.uid()), v_order,
          least(now() + make_interval(mins => q.duration_minutes), q.closes_at))
  on conflict (quiz_id, student_id) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.quiz_attempts where quiz_id = p_quiz_id and student_id = (select auth.uid());
  end if;
  return v_id;
end $$;

create or replace function public.save_quiz_answer(p_attempt_id uuid, p_question_id uuid,
                                                   p_choice smallint default null, p_essay text default null)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts; qq public.quiz_questions;
begin
  select * into a from public.quiz_attempts where id = p_attempt_id and student_id = (select auth.uid());
  if a.id is null then raise exception 'Pengerjaan tidak ditemukan' using errcode = 'P0002'; end if;
  if a.status <> 'in_progress' then raise exception 'Jawaban sudah dikumpulkan' using errcode = 'P0001'; end if;
  -- toleransi 15 detik untuk jeda jaringan
  if now() > a.deadline_at + interval '15 seconds' then
    raise exception 'Waktu pengerjaan sudah habis' using errcode = 'P0001';
  end if;
  select * into qq from public.quiz_questions where id = p_question_id and quiz_id = a.quiz_id;
  if qq.id is null then raise exception 'Soal tidak ditemukan' using errcode = 'P0002'; end if;
  if qq.kind = 'essay' then
    if p_choice is not null then raise exception 'Soal esai tidak memiliki pilihan' using errcode = '22023'; end if;
  elsif p_essay is not null or (p_choice is not null and (p_choice < 0 or p_choice >= cardinality(qq.options))) then
    raise exception 'Pilihan jawaban tidak valid' using errcode = '22023';
  end if;

  insert into public.quiz_answers (attempt_id, question_id, choice, essay, updated_at)
  values (p_attempt_id, p_question_id, p_choice, p_essay, now())
  on conflict (attempt_id, question_id) do update
    set choice = excluded.choice, essay = excluded.essay, updated_at = now();
  return now();
end $$;

-- Mahasiswa mengumpulkan; dosen pengampu bisa memfinalisasi pengerjaan yang waktunya habis.
create or replace function public.submit_quiz_attempt(p_attempt_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts;
begin
  select * into a from public.quiz_attempts where id = p_attempt_id;
  if a.id is null then raise exception 'Pengerjaan tidak ditemukan' using errcode = 'P0002'; end if;
  if a.student_id <> (select auth.uid()) then
    if not public.is_quiz_lecturer(a.quiz_id) then raise exception 'Akses ditolak' using errcode = '42501'; end if;
    if now() <= a.deadline_at then
      raise exception 'Pengerjaan masih berlangsung' using errcode = 'P0001';
    end if;
  end if;
  if a.status = 'submitted' then return; end if;
  update public.quiz_attempts set status = 'submitted', submitted_at = least(now(), deadline_at)
  where id = p_attempt_id;
  perform public._grade_quiz_attempt(p_attempt_id);
end $$;

create or replace function public.finalize_expired_quiz_attempts(p_quiz_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_id uuid; n integer := 0;
begin
  if not public.is_quiz_lecturer(p_quiz_id) then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  for v_id in select id from public.quiz_attempts
              where quiz_id = p_quiz_id and status = 'in_progress' and deadline_at < now() loop
    update public.quiz_attempts set status = 'submitted', submitted_at = deadline_at where id = v_id;
    perform public._grade_quiz_attempt(v_id);
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.grade_quiz_essay(p_attempt_id uuid, p_question_id uuid,
                                                   p_points numeric, p_feedback text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare a public.quiz_attempts; qq public.quiz_questions;
begin
  select * into a from public.quiz_attempts where id = p_attempt_id;
  if a.id is null or not public.is_quiz_lecturer(a.quiz_id) then
    raise exception 'Akses ditolak' using errcode = '42501';
  end if;
  if a.status <> 'submitted' then raise exception 'Pengerjaan belum dikumpulkan' using errcode = 'P0001'; end if;
  select * into qq from public.quiz_questions where id = p_question_id and quiz_id = a.quiz_id and kind = 'essay';
  if qq.id is null then raise exception 'Soal esai tidak ditemukan' using errcode = 'P0002'; end if;
  if p_points < 0 or p_points > qq.points then
    raise exception 'Nilai harus antara 0 dan %', qq.points using errcode = '22003';
  end if;
  insert into public.quiz_answers (attempt_id, question_id, points_awarded, feedback)
  values (p_attempt_id, p_question_id, p_points, nullif(btrim(p_feedback), ''))
  on conflict (attempt_id, question_id) do update
    set points_awarded = excluded.points_awarded, feedback = excluded.feedback, updated_at = now();
  perform public._grade_quiz_attempt(p_attempt_id);
end $$;

-- Data pengerjaan milik mahasiswa: soal (tanpa kunci), jawaban tersimpan, skor hanya bila diizinkan.
create or replace function public.get_my_quiz_attempt(p_quiz_id uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare q public.quizzes; a public.quiz_attempts; v_show boolean;
begin
  select * into q from public.quizzes where id = p_quiz_id and is_published;
  if q.id is null or not public.is_enrolled(q.class_id) then return null; end if;
  select * into a from public.quiz_attempts where quiz_id = p_quiz_id and student_id = (select auth.uid());
  if a.id is null then return jsonb_build_object('attempt', null); end if;
  v_show := q.show_score and a.status = 'submitted' and not a.needs_grading;
  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', a.id, 'status', a.status, 'started_at', a.started_at, 'deadline_at', a.deadline_at,
      'submitted_at', a.submitted_at,
      'score', case when v_show then a.score end,
      'max_score', case when v_show then a.max_score end,
      'needs_grading', a.needs_grading),
    'questions', coalesce((
      select jsonb_agg(jsonb_build_object('id', qq.id, 'kind', qq.kind, 'prompt', qq.prompt,
                                          'options', to_jsonb(qq.options), 'points', qq.points)
                       order by o.ord)
      from unnest(a.question_order) with ordinality as o(qid, ord)
      join public.quiz_questions qq on qq.id = o.qid), '[]'::jsonb),
    'answers', coalesce((
      select jsonb_agg(jsonb_build_object('question_id', qa.question_id, 'choice', qa.choice, 'essay', qa.essay))
      from public.quiz_answers qa where qa.attempt_id = a.id), '[]'::jsonb));
end $$;

-- Ringkasan status kuis untuk daftar mahasiswa (tanpa membuka soal).
create or replace function public.my_quiz_statuses(p_class_ids uuid[] default null)
returns table (quiz_id uuid, status public.attempt_status, deadline_at timestamptz, submitted_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.quiz_id, a.status, a.deadline_at, a.submitted_at
  from public.quiz_attempts a
  join public.quizzes q on q.id = a.quiz_id
  where a.student_id = (select auth.uid())
    and (p_class_ids is null or q.class_id = any (p_class_ids))
$$;

-- =====================================================================
-- 9. HAK AKSES FUNGSI
-- =====================================================================
revoke execute on function
  public.is_quiz_lecturer(uuid), public.has_quiz_attempt(uuid), public.quiz_has_attempts(uuid),
  public.thread_class(uuid), public.protect_forum_thread(), public.protect_forum_post(),
  public.forum_link(uuid, uuid, uuid), public.after_forum_post(), public.notify_forum_thread(),
  public.notify_quiz_published(), public.protect_quiz_with_attempts(), public._grade_quiz_attempt(uuid),
  public.start_quiz_attempt(uuid), public.save_quiz_answer(uuid, uuid, smallint, text),
  public.submit_quiz_attempt(uuid), public.finalize_expired_quiz_attempts(uuid),
  public.grade_quiz_essay(uuid, uuid, numeric, text), public.get_my_quiz_attempt(uuid),
  public.my_quiz_statuses(uuid[])
from public, anon;

revoke execute on function
  public.protect_forum_thread(), public.protect_forum_post(), public.after_forum_post(),
  public.notify_forum_thread(), public.notify_quiz_published(), public.protect_quiz_with_attempts(),
  public._grade_quiz_attempt(uuid), public.forum_link(uuid, uuid, uuid)
from authenticated;

grant execute on function
  public.is_quiz_lecturer(uuid), public.has_quiz_attempt(uuid), public.quiz_has_attempts(uuid),
  public.thread_class(uuid),
  public.start_quiz_attempt(uuid), public.save_quiz_answer(uuid, uuid, smallint, text),
  public.submit_quiz_attempt(uuid), public.finalize_expired_quiz_attempts(uuid),
  public.grade_quiz_essay(uuid, uuid, numeric, text), public.get_my_quiz_attempt(uuid),
  public.my_quiz_statuses(uuid[])
to authenticated;

grant execute on function public._grade_quiz_attempt(uuid) to service_role;

revoke all on public.quizzes, public.quiz_questions, public.quiz_answer_keys, public.quiz_attempts,
  public.quiz_answers, public.forum_threads, public.forum_posts, public.calendar_events from anon;
-- Pengerjaan & jawaban hanya diubah lewat RPC.
revoke insert, update, delete on public.quiz_attempts, public.quiz_answers from authenticated;
