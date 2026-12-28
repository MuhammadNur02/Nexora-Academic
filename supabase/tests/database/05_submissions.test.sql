-- handle_submission (FR-TGS-04/05/06): status otomatis, tolak bila tertutup, field nilai tidak bisa dipalsukan.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

create temp table _a as
select cc.id as class_id,
       gen_random_uuid() as late_ok, gen_random_uuid() as late_no, gen_random_uuid() as open_id
from public.course_classes cc
join public.courses c on c.id = cc.course_id and c.code = 'PIF505'
join public.academic_periods p on p.id = cc.period_id and p.is_active
where cc.class_name = 'A';
grant select on _a to authenticated;

insert into public.assignments (id, class_id, title, instructions, due_at, allow_late, created_by)
select late_ok, class_id, 'pgTAP lewat boleh', 'x', now() - interval '1 day', true, '00000000-0000-4000-8000-0000000000d1'::uuid from _a
union all
select late_no, class_id, 'pgTAP lewat tutup', 'x', now() - interval '1 day', false, '00000000-0000-4000-8000-0000000000d1'::uuid from _a
union all
select open_id, class_id, 'pgTAP terbuka', 'x', now() + interval '1 day', true, '00000000-0000-4000-8000-0000000000d1'::uuid from _a;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
set local role authenticated;

-- Lewat tenggat, allow_late → 'late'; mencoba memalsukan skor diabaikan
insert into public.submissions (assignment_id, student_id, storage_path, file_name, file_size, mime_type, score, status)
select late_ok, '00000000-0000-4000-8000-000000002401', late_ok || '/x/1-a.pdf', 'a.pdf', 10, 'application/pdf', 100, 'graded'
from _a;
select is((select status::text from public.submissions where assignment_id = (select late_ok from _a)), 'late',
  'lewat tenggat & allow_late → late');
select is((select score from public.submissions where assignment_id = (select late_ok from _a)), null::numeric,
  'mahasiswa tidak bisa mengisi skor sendiri');

-- Lewat tenggat tanpa allow_late → ditolak
select throws_ok(
  format($$insert into public.submissions (assignment_id, student_id, storage_path, file_name, file_size, mime_type)
           values (%L, '00000000-0000-4000-8000-000000002401', 'p', 'a.pdf', 10, 'application/pdf')$$,
         (select late_no from _a)),
  'P0001', 'Batas waktu pengumpulan telah lewat', 'lewat tenggat & allow_late = false → ditolak');

-- Sebelum tenggat → submitted; resubmit menaikkan attempt
insert into public.submissions (assignment_id, student_id, storage_path, file_name, file_size, mime_type)
select open_id, '00000000-0000-4000-8000-000000002401', 'p1', 'a.pdf', 10, 'application/pdf' from _a;
select is((select status::text from public.submissions where assignment_id = (select open_id from _a)), 'submitted',
  'sebelum tenggat → submitted');
update public.submissions set storage_path = 'p2', file_name = 'b.pdf'
where assignment_id = (select open_id from _a);
select is((select attempt from public.submissions where assignment_id = (select open_id from _a)), 2::smallint,
  'resubmit → attempt 2');
reset role;

-- Dinilai (sebagai superuser, mewakili dosen) → mahasiswa tidak bisa mengubah lagi
select set_config('request.jwt.claims', '', true); -- tanpa klaim: trigger tidak menganggapnya mahasiswa
update public.submissions set status = 'graded', score = 80 where assignment_id = (select open_id from _a);
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
set local role authenticated;
update public.submissions set file_name = 'c.pdf' where assignment_id = (select open_id from _a);
select is((select file_name from public.submissions where assignment_id = (select open_id from _a)), 'b.pdf',
  'submission dinilai tidak bisa diganti (RLS)');
select is((select score from public.submissions where assignment_id = (select open_id from _a)), 80::numeric,
  'nilai tetap utuh');
reset role;

select * from finish();
rollback;
