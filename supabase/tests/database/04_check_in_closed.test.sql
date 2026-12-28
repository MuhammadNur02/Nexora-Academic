-- check_in_attendance: sesi yang sudah DITUTUP (dosen / pg_cron) dijawab EXPIRED, bukan INVALID.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

delete from public.attendance_attempts where user_id = '00000000-0000-4000-8000-000000002401';

-- Kelas aktif Rina (PIF505 A), pertemuan uji 15
insert into public.attendance_sessions (class_id, meeting_number, token, opened_by, opened_at, expires_at, closed_at, topic)
select cc.id, 15, 'TSTCLS', '00000000-0000-4000-8000-0000000000d1',
       now() - interval '30 minutes', now() - interval '20 minutes', now() - interval '19 minutes', 'pgTAP ditutup'
from public.course_classes cc
join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
join public.academic_periods p on p.id = cc.period_id and p.is_active
where cc.class_name = 'A';

-- Ditutup manual sebelum kedaluwarsa → tetap berakhir
insert into public.attendance_sessions (class_id, meeting_number, token, opened_by, opened_at, expires_at, closed_at, topic)
select cc.id, 16, 'TSTMNL', '00000000-0000-4000-8000-0000000000d1',
       now() - interval '5 minutes', now() + interval '10 minutes', now() - interval '1 minute', 'pgTAP manual'
from public.course_classes cc
join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
join public.academic_periods p on p.id = cc.period_id and p.is_active
where cc.class_name = 'A';

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
set local role authenticated;

select is(public.check_in_attendance('TSTCLS', 'token') ->> 'code', 'EXPIRED',
  'sesi kedaluwarsa yang sudah ditutup cron → EXPIRED');
select is(public.check_in_attendance('tstmnl', 'token') ->> 'code', 'EXPIRED',
  'sesi ditutup dosen sebelum waktunya → EXPIRED');
select is(public.check_in_attendance('QQQQQQ', 'token') ->> 'code', 'INVALID',
  'token tidak dikenal tetap INVALID');
reset role;

select * from finish();
rollback;
