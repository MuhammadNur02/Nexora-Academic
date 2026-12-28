-- Nama panggilan (opsional) untuk sapaan di dashboard ("Selamat pagi, Julian.").
-- Boleh diubah pemilik profil sendiri (tidak termasuk field yang dilindungi protect_profile_fields).
alter table public.profiles
  add column nickname text
  constraint profiles_nickname_check check (nickname is null or char_length(btrim(nickname)) between 1 and 30);

comment on column public.profiles.nickname is 'Nama panggilan untuk sapaan; null = pakai kata pertama nama lengkap.';
