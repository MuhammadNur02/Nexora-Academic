-- Admin (T5.7): bentrok ruang/dosen ditolak, pengampu wajib dosen, ganti periode aktif hanya admin.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

select cc.id as cid, cc.room, cc.day, cc.start_time, cc.end_time, cc.lecturer_id, cc.period_id, cc.course_id
from public.course_classes cc join public.academic_periods p on p.id = cc.period_id
where p.is_active and cc.lecturer_id = '00000000-0000-4000-8000-0000000000d1'
order by cc.day, cc.start_time limit 1 \gset

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;

select throws_like(
  format($$insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room)
           values (%L, %L, '00000000-0000-4000-8000-0000000000d8', 'Z1', %L, %L, %L, %L)$$,
         :'course_id', :'period_id', :'day', :'start_time', :'end_time', upper(:'room')),
  'Bentrok ruang%', 'ruang yang sama (beda huruf besar) pada jam tumpang tindih ditolak');

select throws_like(
  format($$insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room)
           values (%L, %L, %L, 'Z2', %L, %L, %L, 'Ruang Uji 999')$$,
         :'course_id', :'period_id', :'lecturer_id', :'day', :'start_time', :'end_time'),
  'Bentrok dosen%', 'dosen yang sama pada jam tumpang tindih ditolak');

select lives_ok(
  format($$insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room)
           values (%L, %L, %L, 'Z3', 'sabtu', '19:00', '20:00', 'Ruang Uji 996'),
                  (%L, %L, %L, 'Z6', 'sabtu', '20:00', '21:00', 'Ruang Uji 996')$$,
         :'course_id', :'period_id', :'lecturer_id', :'course_id', :'period_id', :'lecturer_id'),
  'kelas bersambung (selesai = mulai) di ruang & dosen sama diterima');

select throws_like(
  format($$insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room)
           values (%L, %L, '00000000-0000-4000-8000-000000002401', 'Z4', 'sabtu', '20:00', '21:00', 'Ruang Uji 998')$$,
         :'course_id', :'period_id'),
  'Pengampu harus akun dosen', 'mahasiswa tidak bisa jadi pengampu');

select lives_ok($$select public.set_active_period((select id from public.academic_periods where code = '20252'))$$,
  'admin mengganti periode aktif');
select is((select code from public.academic_periods where is_active), '20252', 'tepat satu periode aktif');

reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}', true);
set local role authenticated;
select throws_ok($$select public.set_active_period((select id from public.academic_periods where code = '20261'))$$,
  '42501', 'Akses ditolak', 'dosen tidak bisa mengganti periode aktif');
select throws_ok(
  format($$insert into public.course_classes (course_id, period_id, lecturer_id, class_name, day, start_time, end_time, room)
           values (%L, %L, %L, 'Z5', 'sabtu', '06:00', '07:00', 'Ruang Uji 997')$$, :'course_id', :'period_id', :'lecturer_id'),
  '42501', null, 'dosen tidak bisa membuat penawaran kelas (RLS)');

select * from finish();
rollback;
