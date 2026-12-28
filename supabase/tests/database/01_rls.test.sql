-- T2.4.4 — RLS per tabel: pemilik bisa · peran lain ditolak · anon ditolak.
-- Jalankan: pnpm db:test  (butuh `supabase start` + seed). Semua dalam transaksi → di-rollback.
begin;
create extension if not exists pgtap with schema extensions;
-- Isolasi dari E2E: KRS Bima periode aktif dikosongkan (ikut di-rollback)
delete from public.enrollments where krs_id in (select k.id from public.krs k join public.academic_periods p on p.id = k.period_id and p.is_active where k.student_id = '00000000-0000-4000-8000-000000002501');
delete from public.krs k using public.academic_periods p where p.id = k.period_id and p.is_active and k.student_id = '00000000-0000-4000-8000-000000002501';

select plan(24);

-- ID dari supabase/seed.sql
\set rina   '''00000000-0000-4000-8000-000000002401'''
\set rizky  '''00000000-0000-4000-8000-000000002406'''
\set d1     '''00000000-0000-4000-8000-0000000000d1'''
\set d2     '''00000000-0000-4000-8000-0000000000d2'''
\set admin  '''00000000-0000-4000-8000-0000000000a1'''

create function pg_temp.login(p_uid uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p_uid, 'role', 'authenticated')::text, true);
  select set_config('role', 'authenticated', true);
$$;
create function pg_temp.logout() returns void language sql as $$
  select set_config('role', 'postgres', true);
  select set_config('request.jwt.claims', '', true);
$$;

-- Total KRS dihitung sebagai superuser, untuk dibandingkan dengan pandangan admin
create temp table _krs_total as select count(*) as n from public.krs;
grant select on _krs_total to authenticated;

-- ── RLS aktif di semua tabel public ───────────────────────────────────
select is(
  (select count(*) from pg_tables where schemaname = 'public' and not rowsecurity),
  0::bigint, 'RLS aktif di semua tabel public');

-- ── Anon: tidak menyentuh tabel & fungsi apa pun ──────────────────────
set local role anon;
select throws_ok('select 1 from public.profiles limit 1', '42501', null, 'anon: profiles ditolak');
select throws_ok('select 1 from public.grades limit 1', '42501', null, 'anon: grades ditolak');
select throws_ok('select public.get_my_role()', '42501', null, 'anon: eksekusi fungsi ditolak');
reset role;

-- ── Mahasiswa (Rina) ──────────────────────────────────────────────────
select pg_temp.login(:rina);
select is((select count(*) from public.krs where student_id <> :rina), 0::bigint,
  'mahasiswa: hanya melihat KRS sendiri');
select ok((select count(*) from public.krs) > 0, 'mahasiswa: KRS sendiri terlihat');
select is((select count(*) from public.grades g join public.enrollments e on e.id = g.enrollment_id
           where e.student_id <> :rina), 0::bigint, 'mahasiswa: hanya melihat nilai sendiri');
select is((select count(*) from public.submissions where student_id <> :rina), 0::bigint,
  'mahasiswa: tidak melihat submission mahasiswa lain');
select is((select count(*) from public.notifications where user_id <> :rina), 0::bigint,
  'mahasiswa: hanya notifikasi sendiri');
select is((select count(*) from public.audit_logs), 0::bigint, 'mahasiswa: audit log tidak terlihat');
select is((select count(*) from public.profiles where role = 'mahasiswa' and id <> :rina), 0::bigint,
  'mahasiswa: tidak melihat profil mahasiswa lain');
select throws_ok(
  $$insert into public.krs (student_id, period_id, max_credits)
    select '00000000-0000-4000-8000-000000002401', id, 99 from public.academic_periods where is_active$$,
  '42501', null, 'mahasiswa: tidak bisa membuat KRS langsung (wajib ensure_krs)');
select throws_ok(
  $$update public.profiles set role = 'admin' where id = '00000000-0000-4000-8000-000000002401'$$,
  '42501', null, 'mahasiswa: tidak bisa menaikkan peran sendiri');
select throws_ok(
  $$update public.notifications set title = 'diubah' where user_id = '00000000-0000-4000-8000-000000002401'$$,
  '42501', null, 'mahasiswa: tidak bisa mengubah isi notifikasi');
select lives_ok(
  $$update public.notifications set read_at = now() where user_id = '00000000-0000-4000-8000-000000002401'$$,
  'mahasiswa: bisa menandai notifikasi dibaca');
-- update nilai: tidak ada policy → 0 baris terubah (diverifikasi setelah logout)
update public.grades set mid_score = 100
  where enrollment_id in (select id from public.enrollments where student_id = :rina);
select pg_temp.logout();
select is((select count(*) from public.grades g join public.enrollments e on e.id = g.enrollment_id
           where e.student_id = :rina and g.mid_score = 100 and not g.is_finalized
             and g.updated_at = now()), 0::bigint, 'mahasiswa: tidak bisa mengubah nilai sendiri');

-- ── Dosen wali (d1) vs dosen lain (d2) ────────────────────────────────
select pg_temp.login(:d1);
select is((select count(*) from public.krs k join public.profiles p on p.id = k.student_id
           where p.advisor_id is distinct from :d1), 0::bigint,
  'dosen: hanya KRS mahasiswa perwaliannya');
select ok((select count(*) from public.krs where student_id = :rina) > 0, 'dosen wali: melihat KRS Rina');
select is((select count(*) from public.audit_logs), 0::bigint, 'dosen: audit log tidak terlihat');
select pg_temp.logout();

select pg_temp.login(:d2);
select is((select count(*) from public.krs where student_id = :rina), 0::bigint,
  'dosen bukan wali: KRS Rina tidak terlihat');
select is((select count(*) from public.submissions s
           join public.assignments a on a.id = s.assignment_id
           join public.course_classes cc on cc.id = a.class_id
           where cc.lecturer_id <> :d2), 0::bigint,
  'dosen: hanya submission dari kelas yang diampu');
select throws_ok(
  $$update public.course_classes set room = 'X' where lecturer_id = '00000000-0000-4000-8000-0000000000d2'$$,
  '42501', null, 'dosen: tidak bisa mengubah jadwal/ruang kelas');
select pg_temp.logout();

-- ── Admin ─────────────────────────────────────────────────────────────
select pg_temp.login(:admin);
select is((select count(*) from public.krs), (select n from _krs_total),
  'admin: melihat seluruh KRS');
select pg_temp.logout();
select is((select count(*) from public.krs), 79::bigint, 'jumlah KRS seed sesuai (79)');

select * from finish();
rollback;
