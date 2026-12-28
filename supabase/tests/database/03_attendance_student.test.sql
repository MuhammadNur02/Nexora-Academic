-- my_attendance: mahasiswa hanya melihat kehadiran sendiri; token sesi tidak pernah terbaca mahasiswa.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

-- Nilai acuan dihitung sebagai superuser
create temp table _ref as
select (select id from public.academic_periods where is_active) as period_id,
       (select count(*) from public.attendance_records ar
          join public.attendance_sessions s on s.id = ar.session_id
          join public.course_classes cc on cc.id = s.class_id
          join public.academic_periods p on p.id = cc.period_id and p.is_active
         where ar.student_id = '00000000-0000-4000-8000-000000002401' and ar.status = 'hadir') as hadir;
grant select on _ref to authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
set local role authenticated;

select ok((select count(*) from public.my_attendance((select period_id from _ref))) > 0,
  'Rina: rekap kehadiran periode aktif terisi');
select is((select count(*) from public.my_attendance((select period_id from _ref)) a
           where a.class_id not in (select class_id from public.enrollments
                                    where student_id = '00000000-0000-4000-8000-000000002401')),
  0::bigint, 'Rina: hanya kelas yang diikuti');
select is((select count(*) from public.my_attendance((select period_id from _ref)) where status = 'hadir'),
  (select hadir from _ref), 'Rina: jumlah hadir sesuai data sebenarnya');
select is((select count(*) from public.attendance_sessions), 0::bigint,
  'mahasiswa tidak bisa SELECT attendance_sessions (token aman)');
reset role;

set local role anon;
select throws_ok($$select * from public.my_attendance(gen_random_uuid())$$, '42501', null,
  'anon: my_attendance ditolak');
reset role;

select * from finish();
rollback;
