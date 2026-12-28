-- T2.4.5 — RPC KRS & absensi. Skenario memakai Bima (2501): belum punya KRS di periode aktif,
-- dosen wali = d1. Semua dalam transaksi → di-rollback.
begin;
create extension if not exists pgtap with schema extensions;
-- Isolasi dari E2E: KRS Bima periode aktif dikosongkan (ikut di-rollback)
delete from public.enrollments where krs_id in (select k.id from public.krs k join public.academic_periods p on p.id = k.period_id and p.is_active where k.student_id = '00000000-0000-4000-8000-000000002501');
delete from public.krs k using public.academic_periods p where p.id = k.period_id and p.is_active and k.student_id = '00000000-0000-4000-8000-000000002501';

select plan(21);

create function pg_temp.login(p_uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.logout() returns void language sql as $$
  select set_config('role', 'postgres', true);
  select set_config('request.jwt.claims', '', true);
$$;

-- Kelas aktif yang dipakai skenario (dikunci sebagai superuser)
create temp table _cls as
select c.code || cc.class_name as k, cc.id
from public.course_classes cc
join public.courses c on c.id = cc.course_id
join public.academic_periods p on p.id = cc.period_id and p.is_active
where c.code || cc.class_name in ('PIF301A', 'PIF301B', 'PIF501A', 'PIF502B', 'PIF302A');
grant select on _cls to authenticated;
create temp table _ctx (k text primary key, v text);
grant all on _ctx to authenticated;

select is((select count(*) from _cls), 5::bigint, 'seed: 5 kelas skenario tersedia');

-- ── KRS ───────────────────────────────────────────────────────────────
select pg_temp.login('00000000-0000-4000-8000-000000002501');
insert into _ctx select 'krs', (public.ensure_krs()).id::text;
select is((select status::text from public.krs where id = (select v::uuid from _ctx where k = 'krs')),
  'draft', 'ensure_krs: membuat KRS draf');
select is((public.ensure_krs()).id::text, (select v from _ctx where k = 'krs'),
  'ensure_krs: idempoten (KRS yang sama)');

select ok('KRS masih kosong' = any (public.validate_krs((select v::uuid from _ctx where k = 'krs'))),
  'validate_krs: KRS kosong ditolak');

insert into public.krs_items (krs_id, class_id)
select (select v::uuid from _ctx where k = 'krs'), id from _cls where k in ('PIF301A', 'PIF301B');
select ok(exists (select 1 from unnest(public.validate_krs((select v::uuid from _ctx where k = 'krs'))) e
                  where e like '%lebih dari satu kelas%'),
  'validate_krs: MK sama di dua kelas ditolak');

delete from public.krs_items where class_id = (select id from _cls where k = 'PIF301B');
insert into public.krs_items (krs_id, class_id)
select (select v::uuid from _ctx where k = 'krs'), id from _cls where k in ('PIF501A', 'PIF502B');
select ok(exists (select 1 from unnest(public.validate_krs((select v::uuid from _ctx where k = 'krs'))) e
                  where e like 'Bentrok jadwal hari Senin%'),
  'validate_krs: bentrok jadwal terdeteksi');
select throws_ok(
  $$select public.submit_krs((select v::uuid from _ctx where k = 'krs'))$$,
  'P0001', null, 'submit_krs: KRS bentrok tidak bisa diajukan');

select throws_ok(
  $$insert into public.krs_items (krs_id, class_id)
    select k.id, cc.id from public.krs k, public.course_classes cc
    join public.academic_periods p on p.id = cc.period_id and not p.is_active
    where k.id = (select v::uuid from _ctx where k = 'krs') limit 1$$,
  '42501', null, 'krs_items: kelas dari periode lain ditolak RLS');

delete from public.krs_items where class_id in (select id from _cls where k in ('PIF501A', 'PIF502B'));
-- batas SKS: turunkan max_credits sebagai superuser
select pg_temp.logout();
update public.krs set max_credits = 2 where id = (select v::uuid from _ctx where k = 'krs');
select pg_temp.login('00000000-0000-4000-8000-000000002501');
select ok(exists (select 1 from unnest(public.validate_krs((select v::uuid from _ctx where k = 'krs'))) e
                  where e like '%melebihi batas 2 SKS%'),
  'validate_krs: kelebihan SKS ditolak');
select pg_temp.logout();
update public.krs set max_credits = 24 where id = (select v::uuid from _ctx where k = 'krs');
select pg_temp.login('00000000-0000-4000-8000-000000002501');

select is(cardinality(public.validate_krs((select v::uuid from _ctx where k = 'krs'))), 0,
  'validate_krs: KRS valid (hanya PIF301A)');
select is((public.submit_krs((select v::uuid from _ctx where k = 'krs'))).status::text, 'submitted',
  'submit_krs: KRS valid terkirim');
select pg_temp.logout();

-- Dosen bukan wali tidak bisa meninjau
select pg_temp.login('00000000-0000-4000-8000-0000000000d2');
select throws_ok(
  $$select public.review_krs((select v::uuid from _ctx where k = 'krs'), true)$$,
  '42501', null, 'review_krs: dosen bukan wali ditolak');
select pg_temp.logout();

select pg_temp.login('00000000-0000-4000-8000-0000000000d1');
select throws_ok(
  $$select public.review_krs((select v::uuid from _ctx where k = 'krs'), false, 'kurang')$$,
  'P0001', null, 'review_krs: catatan penolakan < 10 karakter ditolak');
select is((public.review_krs((select v::uuid from _ctx where k = 'krs'), true)).status::text, 'approved',
  'review_krs: dosen wali menyetujui');
select pg_temp.logout();

select is((select count(*) from public.enrollments e join public.grades g on g.enrollment_id = e.id
           where e.krs_id = (select v::uuid from _ctx where k = 'krs') and e.status = 'active'), 1::bigint,
  'approve: enrollment + baris nilai dibuat');

-- ── Absensi ───────────────────────────────────────────────────────────
select pg_temp.login('00000000-0000-4000-8000-0000000000d1');
insert into _ctx select 'token', (public.open_attendance_session(
  (select id from _cls where k = 'PIF301A'), 14::smallint, 10)).token;
select pg_temp.logout();

select pg_temp.login('00000000-0000-4000-8000-000000002406'); -- Rizky: bukan peserta PIF301A
select is(public.check_in_attendance((select v from _ctx where k = 'token')) ->> 'code', 'NOT_ENROLLED',
  'check_in: bukan peserta ditolak');
select pg_temp.logout();

select pg_temp.login('00000000-0000-4000-8000-000000002501');
select is(public.check_in_attendance('ZZZZZZ') ->> 'code', 'INVALID', 'check_in: token salah ditolak');
select is(public.check_in_attendance(lower((select v from _ctx where k = 'token'))) ->> 'code', 'OK',
  'check_in: token benar (tidak peka huruf besar/kecil) tercatat');
select is(public.check_in_attendance((select v from _ctx where k = 'token')) ->> 'code', 'ALREADY',
  'check_in: duplikat ditolak');
select pg_temp.logout();

update public.attendance_sessions set opened_at = now() - interval '11 minutes', expires_at = now() - interval '1 second'
  where token = (select v from _ctx where k = 'token');
select pg_temp.login('00000000-0000-4000-8000-000000002501');
select is(public.check_in_attendance((select v from _ctx where k = 'token')) ->> 'code', 'EXPIRED',
  'check_in: sesi kedaluwarsa ditolak');
-- sudah 3 gagal (INVALID, ALREADY, EXPIRED) → 2 lagi → percobaan ke-6 terkunci
do $$ begin perform public.check_in_attendance('ZZZZZZ'); perform public.check_in_attendance('ZZZZZZ'); end $$;
select is(public.check_in_attendance('ZZZZZZ') ->> 'code', 'RATE_LIMITED', 'check_in: rate limit 5 gagal / 5 menit');
select pg_temp.logout();

select * from finish();
rollback;
