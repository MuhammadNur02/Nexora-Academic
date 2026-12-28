-- Profil (T4.7.1): user hanya mengubah telepon & avatar milik sendiri; field identitas terkunci.
begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000002401","role":"authenticated"}', true);
set local role authenticated;

select lives_ok(
  $$update public.profiles set phone = '+62 812-0000-1111' where id = '00000000-0000-4000-8000-000000002401'$$,
  'mahasiswa boleh mengubah telepon sendiri');

select lives_ok(
  $$update public.profiles
      set avatar_url = 'http://127.0.0.1:57321/storage/v1/object/public/avatars/00000000-0000-4000-8000-000000002401/1766700000000.png'
    where id = '00000000-0000-4000-8000-000000002401'$$,
  'avatar dari folder sendiri diterima');

select throws_ok(
  $$update public.profiles
      set avatar_url = 'http://127.0.0.1:57321/storage/v1/object/public/avatars/00000000-0000-4000-8000-000000002501/1.png'
    where id = '00000000-0000-4000-8000-000000002401'$$,
  '23514', null, 'avatar dari folder user lain ditolak');

select throws_ok(
  $$update public.profiles set avatar_url = 'https://pelacak.example/pixel.gif'
    where id = '00000000-0000-4000-8000-000000002401'$$,
  '23514', null, 'URL eksternal ditolak');

select throws_ok(
  $$update public.profiles set full_name = 'Nama Palsu' where id = '00000000-0000-4000-8000-000000002401'$$,
  '42501', 'Field ini hanya dapat diubah oleh Admin Akademik', 'nama hanya diubah admin');

-- Profil orang lain tidak bisa diubah (RLS self_update → 0 baris)
update public.profiles set phone = '+62 811-1111-1111' where id = '00000000-0000-4000-8000-000000002501';
reset role;
select is((select phone from public.profiles where id = '00000000-0000-4000-8000-000000002501'), null,
  'telepon user lain tidak berubah');

select * from finish();
rollback;
