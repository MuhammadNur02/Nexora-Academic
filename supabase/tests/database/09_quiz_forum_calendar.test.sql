-- Fase 7: kuis (kunci & skor tersembunyi, RPC pengerjaan, penilaian esai), forum (moderasi, notifikasi), kalender.
begin;
create extension if not exists pgtap with schema extensions;
select plan(32);

-- PIF505 A milik dosen.demo; Rina terdaftar, Bima tidak.
select cc.id as cid from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id
where p.is_active and c.code = 'PIF505' and cc.lecturer_id = '00000000-0000-4000-8000-0000000000d1'
limit 1 \gset

-- ---------------------------------------------------------------- dosen menyusun kuis
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
set local role authenticated;

insert into public.quizzes (class_id, kind, title, opens_at, closes_at, duration_minutes, shuffle_questions, created_by)
values (:'cid', 'kuis', 'Kuis Uji pgTAP', now() - interval '1 minute', now() + interval '1 day', 30, false,
        '00000000-0000-4000-8000-0000000000d1')
returning id as qid \gset

insert into public.quiz_questions (quiz_id, position, kind, prompt, options, points)
values (:'qid', 1, 'mcq', 'Soal PG', array['A', 'B', 'C'], 4) returning id as q1 \gset
insert into public.quiz_questions (quiz_id, position, kind, prompt, options, points)
values (:'qid', 2, 'true_false', 'Soal B/S', array['Benar', 'Salah'], 2) returning id as q2 \gset
insert into public.quiz_questions (quiz_id, position, kind, prompt, points)
values (:'qid', 3, 'essay', 'Soal esai', 10) returning id as q3 \gset
insert into public.quiz_answer_keys (question_id, correct_index) values (:'q1', 1), (:'q2', 0);

select throws_ok(
  format($$insert into public.quiz_questions (quiz_id, position, kind, prompt, options) values (%L, 4, 'mcq', 'x', array['satu'])$$, :'qid'),
  '23514', null, 'soal PG minimal dua pilihan');

-- ---------------------------------------------------------------- mahasiswa sebelum terbit
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
select is((select count(*)::int from public.quizzes where id = :'qid'), 0, 'kuis draf tidak terlihat mahasiswa');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
update public.quizzes set is_published = true where id = :'qid';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
select is((select count(*)::int from public.quizzes where id = :'qid'), 1, 'kuis terbit terlihat mahasiswa terdaftar');
select is((select count(*)::int from public.quiz_questions where quiz_id = :'qid'), 0, 'soal tersembunyi sebelum mulai');
select is((select count(*)::int from public.quiz_answer_keys), 0, 'kunci jawaban tidak pernah terbaca mahasiswa');

select public.start_quiz_attempt(:'qid') as aid \gset
select is(public.start_quiz_attempt(:'qid'), :'aid'::uuid, 'memulai ulang mengembalikan pengerjaan yang sama');
select is((select count(*)::int from public.quiz_questions where quiz_id = :'qid'), 3, 'soal terlihat setelah mulai');
select is((select count(*)::int from public.quiz_answer_keys), 0, 'kunci tetap tersembunyi saat mengerjakan');
select is((select count(*)::int from public.quiz_attempts), 0, 'tabel pengerjaan tidak dibaca langsung oleh mahasiswa');

select lives_ok(format($$select public.save_quiz_answer(%L, %L, 1::smallint)$$, :'aid', :'q1'), 'simpan jawaban PG');
select lives_ok(format($$select public.save_quiz_answer(%L, %L, 1::smallint)$$, :'aid', :'q2'), 'simpan jawaban B/S (salah)');
select lives_ok(format($$select public.save_quiz_answer(%L, %L, null, 'Jawaban esai saya')$$, :'aid', :'q3'), 'simpan esai');
select throws_ok(format($$select public.save_quiz_answer(%L, %L, 5::smallint)$$, :'aid', :'q1'),
  '22023', 'Pilihan jawaban tidak valid', 'pilihan di luar rentang ditolak');
select throws_ok(format($$insert into public.quiz_answers (attempt_id, question_id, choice) values (%L, %L, 1)$$, :'aid', :'q1'),
  '42501', null, 'jawaban tidak bisa ditulis langsung');

select is((public.get_my_quiz_attempt(:'qid') -> 'questions' -> 0 ->> 'id'), :'q1', 'urutan soal mengikuti posisi bila tidak diacak');
select ok(not (public.get_my_quiz_attempt(:'qid')::text like '%correct_index%'), 'RPC tidak memuat kunci jawaban');

select lives_ok(format($$select public.submit_quiz_attempt(%L)$$, :'aid'), 'kumpulkan pengerjaan');
select is(public.get_my_quiz_attempt(:'qid') -> 'attempt' ->> 'score', null, 'skor disamarkan bila show_score mati');
select throws_ok(format($$select public.save_quiz_answer(%L, %L, 0::smallint)$$, :'aid', :'q1'),
  'P0001', 'Jawaban sudah dikumpulkan', 'tidak bisa mengubah jawaban setelah dikumpulkan');

-- ---------------------------------------------------------------- mahasiswa lain & dosen
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002501","role":"authenticated"}', true);
select throws_ok(format($$select public.start_quiz_attempt(%L)$$, :'qid'), '42501', 'Anda tidak terdaftar di kelas ini',
  'mahasiswa di luar kelas tidak bisa mengerjakan');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select is((select score from public.quiz_attempts where id = :'aid'), 4::numeric, 'PG dinilai otomatis (B/S salah = 0)');
select ok((select needs_grading from public.quiz_attempts where id = :'aid'), 'esai menunggu penilaian dosen');
select throws_ok(format($$insert into public.quiz_questions (quiz_id, position, kind, prompt, options) values (%L, 9, 'mcq', 'baru', array['a','b'])$$, :'qid'),
  '42501', null, 'soal terkunci setelah ada pengerjaan');
select lives_ok(format($$select public.grade_quiz_essay(%L, %L, 7, 'Cukup baik')$$, :'aid', :'q3'), 'dosen menilai esai');
select is((select score::numeric from public.quiz_attempts where id = :'aid'), 11::numeric, 'skor total diperbarui setelah esai dinilai');

-- ---------------------------------------------------------------- forum
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
insert into public.forum_threads (class_id, author_id, title, body, is_pinned)
values (:'cid', '00000000-0000-4000-8000-000000002401', 'Pertanyaan uji forum', 'Isi pertanyaan', true)
returning id as tid \gset
select ok(not (select is_pinned from public.forum_threads where id = :'tid'), 'mahasiswa tidak bisa menyematkan diskusi');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002501","role":"authenticated"}', true);
select is((select count(*)::int from public.forum_threads where id = :'tid'), 0, 'diskusi kelas tidak terlihat dari luar kelas');
select throws_ok(format($$insert into public.forum_posts (thread_id, author_id, body) values (%L, '00000000-0000-4000-8000-000000002501', 'x')$$, :'tid'),
  '42501', null, 'non-anggota tidak bisa membalas');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
insert into public.forum_posts (thread_id, author_id, body)
values (:'tid', '00000000-0000-4000-8000-0000000000d1', 'Jawaban dosen') returning id as pid \gset
update public.forum_posts set is_answer = true where id = :'pid';

-- ---------------------------------------------------------------- kalender
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
select throws_ok($$insert into public.calendar_events (title, category, starts_on, ends_on) values ('Uji', 'libur', '2027-01-01', '2027-01-01')$$,
  '42501', null, 'mahasiswa tidak bisa menambah agenda kalender');

reset role;
select is((select reply_count from public.forum_threads where id = :'tid'), 1, 'jumlah balasan dihitung trigger');
select ok((select has_answer from public.forum_threads where id = :'tid'), 'diskusi ditandai terjawab');
select is((select count(*)::int from public.notifications
           where user_id = '00000000-0000-4000-8000-000000002401' and type in ('forum_reply', 'forum_answer')
             and created_at > now() - interval '1 minute'), 2, 'penanya dinotifikasi balasan & jawaban dosen');

select * from finish();
rollback;
