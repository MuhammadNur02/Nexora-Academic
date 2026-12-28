-- v3: aturan akademik (skala nilai, batas SKS), EDOM anonim, push subscription, log error & health check.
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

-- PIF501 A periode aktif: dosen.demo pengampu, Julian (2401) peserta & belum mengisi EDOM (seed).
select cc.id as cid from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id
where p.is_active and c.code = 'PIF501' and cc.class_name = 'A' \gset
select cc.id as other_cid from public.course_classes cc
join public.academic_periods p on p.id = cc.period_id
where p.is_active and cc.lecturer_id <> '00000000-0000-4000-8000-0000000000d1' limit 1 \gset
select id as pid from public.academic_periods where is_active \gset

-- ---------------------------------------------------------------- skala nilai
select is((select letter from public.grade_letter(80)), 'AB', 'skala bawaan: 80 → AB');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.set_grade_scale('[{"letter":"A","min_score":0,"point":4}]'::jsonb)$$,
  '42501', null, 'mahasiswa tidak bisa mengubah skala nilai');
select throws_ok($$insert into public.grade_scale (letter, min_score, point) values ('Z', 1, 0)$$,
  '42501', null, 'tabel skala tidak bisa ditulis langsung');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select throws_ok($$select public.set_grade_scale('[{"letter":"A","min_score":80,"point":4},{"letter":"B","min_score":50,"point":3}]'::jsonb)$$,
  'P0001', 'Harus ada tingkat dengan nilai minimum 0', 'skala wajib punya tingkat 0');
select throws_ok($$select public.set_grade_scale('[{"letter":"A","min_score":80,"point":3},{"letter":"B","min_score":0,"point":4}]'::jsonb)$$,
  'P0001', 'Bobot harus menurun mengikuti nilai minimum', 'bobot tidak boleh naik');
select lives_ok($$select public.set_grade_scale('[{"letter":"A","min_score":78,"point":4},{"letter":"B","min_score":60,"point":3},{"letter":"C","min_score":45,"point":2},{"letter":"E","min_score":0,"point":0}]'::jsonb)$$,
  'admin menyimpan skala baru');
select is((select letter from public.grade_letter(80)), 'A', 'grade_letter mengikuti skala baru');
select is((select count(*)::int from public.audit_logs where action = 'settings.grade_scale'), 1, 'perubahan skala tercatat di audit');

-- ---------------------------------------------------------------- batas SKS & pengaturan umum
select throws_ok($$select public.set_academic_rules(20::smallint, 75::smallint, 3::smallint, '[{"min_ips":3,"max_credits":18},{"min_ips":0,"max_credits":24}]'::jsonb)$$,
  'P0001', 'Batas SKS harus menurun mengikuti IPS minimum', 'batas SKS harus menurun');
select lives_ok($$select public.set_academic_rules(20::smallint, 80::smallint, 20::smallint, '[{"min_ips":3,"max_credits":22},{"min_ips":0,"max_credits":16}]'::jsonb)$$,
  'admin menyimpan aturan akademik');
select is((select exam_min_attendance::int from public.academic_settings), 80, 'syarat hadir ujian tersimpan');
select is(public.get_max_credits('00000000-0000-4000-8000-000000002401')::int, 22, 'batas SKS mahasiswa mengikuti aturan baru');

-- ---------------------------------------------------------------- EDOM
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
select jsonb_object_agg(id::text, 4) as scores from public.edom_questions where active \gset
select throws_ok(format($$select public.submit_edom(%L, '{"1":5}'::jsonb)$$, :'cid'),
  'P0001', 'Semua pernyataan wajib dinilai 1–5', 'EDOM wajib menilai semua butir');
select lives_ok(format($$select public.submit_edom(%L, %L::jsonb, 'Materi jelas')$$, :'cid', :'scores'),
  'mahasiswa peserta mengirim EDOM');
select throws_ok(format($$select public.submit_edom(%L, %L::jsonb)$$, :'cid', :'scores'),
  'P0001', 'EDOM untuk kelas ini sudah Anda isi', 'EDOM hanya sekali per kelas');
select ok((select bool_and(student_id = '00000000-0000-4000-8000-000000002401') from public.edom_responses),
  'mahasiswa hanya melihat respons miliknya');
select throws_ok(format($$insert into public.edom_responses (class_id, student_id) values (%L, '00000000-0000-4000-8000-000000002401')$$, :'cid'),
  '42501', null, 'respons tidak bisa ditulis langsung');
select throws_ok(format($$select public.edom_class_summary(%L)$$, :'cid'),
  '42501', null, 'mahasiswa tidak bisa membaca rekap EDOM');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002501","role":"authenticated"}', true);
select throws_ok(format($$select public.submit_edom(%L, %L::jsonb)$$, :'cid', :'scores'),
  'P0001', 'EDOM untuk kelas ini belum dibuka atau Anda bukan peserta kelas', 'bukan peserta ditolak');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select is((public.edom_class_summary(:'cid') ->> 'visible')::boolean, false, 'di bawah ambang (20) hasil disembunyikan');
select is(public.edom_class_summary(:'cid') -> 'average', 'null'::jsonb, 'rata-rata tidak bocor di bawah ambang');
select throws_ok(format($$select public.edom_class_summary(%L)$$, :'other_cid'),
  '42501', null, 'dosen tidak bisa membaca EDOM kelas lain');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
select lives_ok($$select public.set_academic_rules(20::smallint, 75::smallint, 2::smallint, '[{"min_ips":0,"max_credits":20}]'::jsonb)$$,
  'ambang EDOM diturunkan');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
select ok((public.edom_class_summary(:'cid') ->> 'visible')::boolean, 'hasil tampil setelah ambang terpenuhi');
select is(position('student_id' in public.edom_class_summary(:'cid')::text), 0, 'rekap tidak memuat identitas mahasiswa');

-- ---------------------------------------------------------------- push subscription
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
select public.register_push_subscription('https://push.example.test/abc', repeat('k', 40), repeat('a', 16), 'pgTAP');
select is((select count(*)::int from public.push_subscriptions), 1, 'langganan push tersimpan untuk pemilik');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002501","role":"authenticated"}', true);
select is((select count(*)::int from public.push_subscriptions), 0, 'pengguna lain tidak melihat langganan push');
select public.register_push_subscription('https://push.example.test/abc', repeat('k', 40), repeat('a', 16), 'pgTAP');
select is((select user_id::text from public.push_subscriptions), '00000000-0000-4000-8000-000000002501',
  'browser yang sama berpindah ke akun yang sedang masuk');

-- ---------------------------------------------------------------- log error & health check
set local role anon;
select throws_ok($$select public.log_app_error('rahasia-salah-0000000', 'server', 'x')$$,
  '42501', 'Akses ditolak', 'log error menolak rahasia yang salah');
select is(public.health_check() ->> 'db', 'ok', 'health check terbuka untuk anon');

select * from finish();
rollback;
