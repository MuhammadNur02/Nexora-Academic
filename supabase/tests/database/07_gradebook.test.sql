-- Gradebook (T5.4): kolom turunan terlindungi, override tugas diaudit & reset menghitung ulang.
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

select g.id as gid, g.assignment_score as asg0, g.attendance_score as att0
from public.grades g
join public.enrollments e on e.id = g.enrollment_id
join public.course_classes cc on cc.id = e.class_id
join public.academic_periods p on p.id = cc.period_id
where p.is_active and not g.is_finalized
  and e.student_id = '00000000-0000-4000-8000-000000002402'
  and cc.lecturer_id = '00000000-0000-4000-8000-0000000000d1'
limit 1 \gset

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
set local role authenticated;

update public.grades set attendance_score = 10, mid_score = 80 where id = :'gid';
select is((select attendance_score from public.grades where id = :'gid'), :'att0'::numeric,
  'dosen tidak bisa menulis attendance_score langsung');
select is((select mid_score from public.grades where id = :'gid'), 80::numeric, 'UTS tetap tersimpan');

update public.grades set assignment_score = 11 where id = :'gid';
select is((select assignment_score from public.grades where id = :'gid'), :'asg0'::numeric,
  'nilai tugas tanpa override diabaikan');

update public.grades set assignment_override = true, assignment_score = 95, final_score = 70 where id = :'gid';
select is((select assignment_score from public.grades where id = :'gid'), 95::numeric, 'override menyimpan nilai tugas manual');
select ok((select total_score is not null from public.grades where id = :'gid'), 'nilai akhir dihitung ulang');

update public.grades set assignment_override = false where id = :'gid';
select is((select assignment_score from public.grades where id = :'gid'), :'asg0'::numeric,
  'mematikan override mengembalikan rata-rata tugas otomatis');

reset role;
select is((select count(*)::int from public.audit_logs where entity_id = :'gid'::uuid and action in ('grade.override', 'grade.override_reset')),
  2, 'override & reset tercatat di audit log');

-- Mahasiswa tidak bisa mengubah nilainya sendiri (RLS tanpa policy update)
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002402","role":"authenticated"}', true);
set local role authenticated;
update public.grades set mid_score = 100 where id = :'gid';
reset role;
select is((select mid_score from public.grades where id = :'gid'), 80::numeric, 'mahasiswa tidak bisa mengubah nilai');

-- Finalisasi oleh dosen → notifikasi + audit; setelahnya dosen tidak bisa mengubah
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
set local role authenticated;
update public.grades set is_finalized = true where id = :'gid';
select throws_ok($$update public.grades set mid_score = 10 where id = '$$ || :'gid' || $$'$$,
  '42501', 'Nilai sudah difinalisasi', 'nilai final terkunci untuk dosen');
reset role;
select is((select count(*)::int from public.notifications
           where user_id = '00000000-0000-4000-8000-000000002402' and type = 'grade_finalized'
             and created_at > now() - interval '1 minute'), 1, 'mahasiswa dinotifikasi saat final');
select is((select count(*)::int from public.audit_logs where entity_id = :'gid'::uuid and action = 'grade.finalize'), 1,
  'finalisasi tercatat di audit log');

select * from finish();
rollback;
